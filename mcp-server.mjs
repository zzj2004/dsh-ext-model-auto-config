import readline from "node:readline";
import {
  readConfigSummary,
  resolveApiKey,
  generateUpdatedPatchYaml,
  applyConfig
} from "./lib/config.mjs";
import { fetchEnrichedModels, normalizeBaseURL } from "./lib/fetcher.mjs";

/**
 * Zero-dependency, zero-port MCP stdio server for DeepSeek Harness (@deepseek-ai/dsh-mcp-manager/server).
 * Exposes model auto-configuration tools directly inside DeepSeek Harness chat.
 */
const TOOLS = [
  {
    name: "model_config_list_providers",
    description:
      "查看 DeepSeek Harness 当前 cordis.patch.yml 中已配置的第三方模型供应商与模型参数概况（不返回明文 API Key）。",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "model_config_sync",
    description:
      "根据供应商 ID、URL 和 API Key，自动拉取阿里云百炼 (/api/v1/models) 或 OpenAI 兼容接口的模型元数据，将每个模型自动配置为最强能力（最大上下文、最大输出 token、自动勾选多模态图片输入、自动开启推理等级），并可预览或一键备份写入 DeepSeek Harness 配置文件。",
    inputSchema: {
      type: "object",
      properties: {
        providerId: {
          type: "string",
          description: "供应商 ID（如 aliyun，或新增自定义 ID）"
        },
        baseURL: {
          type: "string",
          description: "Base URL（已有供应商可省略，自动读取 cordis.patch.yml）"
        },
        apiKey: {
          type: "string",
          description: "API Key（已有供应商可省略，自动读取 .credentials.yaml；填写则写入/更新密钥）"
        },
        apiKeyEnv: {
          type: "string",
          description: "可选，自定义 API Key 环境变量名（默认 <PROVIDER>_API_KEY）"
        },
        includeAll: {
          type: "boolean",
          description: "是否导入全部对话模型（默认 false：仅更新当前已配置模型；新供应商自动导入全部）"
        },
        modelIds: {
          type: "array",
          items: { type: "string" },
          description: "可选，显式指定要写入的模型 ID 列表"
        },
        reasoningLevels: {
          type: "integer",
          enum: [3, 4],
          description: "推理等级档位：3=low/medium/high（默认），4=含 xhigh"
        },
        dryRun: {
          type: "boolean",
          description: "是否仅预览不写入（默认 true，设为 false 才会自动备份并写入配置文件）"
        }
      },
      required: ["providerId"],
      additionalProperties: false
    }
  }
];

async function handleToolCall(name, args = {}) {
  if (name === "model_config_list_providers") {
    const summary = readConfigSummary();
    return {
      content: [{ type: "text", text: JSON.stringify(summary, null, 2) }]
    };
  }

  if (name === "model_config_sync") {
    const providerId = String(args.providerId || "").trim();
    if (!providerId) throw new Error("providerId 不能为空");

    const summary = readConfigSummary();
    const existing = summary.providers.find((p) => p.id === providerId);
    const baseURL = normalizeBaseURL(args.baseURL || existing?.baseURL || "");
    const apiKeyEnv = String(
      args.apiKeyEnv || existing?.apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`
    ).trim();
    const apiKey = (typeof args.apiKey === "string" && args.apiKey.trim()) || resolveApiKey(apiKeyEnv);

    if (!baseURL) throw new Error("缺少 baseURL，且 cordis.patch.yml 中未找到该供应商");
    if (!apiKey) throw new Error(`缺少 apiKey，且 .credentials.yaml 中未找到 ${apiKeyEnv}`);

    const existingIds = existing ? existing.models.map((m) => m.id) : [];
    const fetched = await fetchEnrichedModels({ baseURL, apiKey, existingModelIds: existingIds });

    const reasoningTemplate =
      Number(args.reasoningLevels) === 4
        ? { low: "low", medium: "medium", high: "high", xhigh: "xhigh" }
        : { low: "low", medium: "medium", high: "high" };

    let chosen;
    if (Array.isArray(args.modelIds) && args.modelIds.length > 0) {
      const want = new Set(args.modelIds);
      chosen = fetched.models.filter((m) => want.has(m.id));
    } else if (args.includeAll || existingIds.length === 0) {
      chosen = fetched.models.filter((m) => m.isChatModel);
    } else {
      chosen = fetched.models.filter((m) => m.alreadyConfigured);
    }

    const payloadModels = chosen.map((m) => ({
      id: m.id,
      name: m.id,
      contextWindow: m.contextWindow || undefined,
      input: m.supportsImage ? ["text", "image"] : ["text"],
      maxTokens: m.maxTokens || undefined,
      reasoningEfforts: m.supportsReasoning ? { ...reasoningTemplate } : undefined
    }));

    const dryRun = args.dryRun !== false;
    if (dryRun) {
      const preview = generateUpdatedPatchYaml({
        providerId,
        apiKeyEnv,
        baseURL,
        models: payloadModels
      });
      return {
        content: [
          {
            type: "text",
            text:
              `[预览模式 dryRun=true] 数据源: ${fetched.source}，共匹配 ${payloadModels.length} 个模型。\n` +
              `如需真正写入配置文件，请再次调用 model_config_sync 并设置 dryRun: false。\n\n` +
              "```yaml\n" +
              preview.providerPreview +
              "```"
          }
        ]
      };
    }

    const res = applyConfig({
      providerId,
      apiKeyEnv,
      baseURL,
      apiKey: typeof args.apiKey === "string" ? args.apiKey.trim() : "",
      models: payloadModels
    });
    return {
      content: [
        {
          type: "text",
          text:
            `✅ 已成功将供应商「${res.providerId}」的 ${res.modelCount} 个模型最强配置写入 ${res.patchPath}！\n` +
            `📦 原配置备份：${res.patchBackup}\n` +
            (res.updatedKey ? `🔑 已写入/更新密钥 ${res.apiKeyEnv}（原密钥备份：${res.credBackup}）\n` : "") +
            `💡 如界面未立即刷新，请重新打开设置页。`
        }
      ]
    };
  }

  throw new Error(`未知工具: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (id === undefined || id === null) return;

  try {
    if (method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "dsh-model-auto-config", version: "2.1.0" }
        }
      });
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      return send({ jsonrpc: "2.0", id, result });
    }
    if (method === "ping") {
      return send({ jsonrpc: "2.0", id, result: {} });
    }
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    });
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        content: [{ type: "text", text: `❌ ${err?.message || String(err)}` }]
      }
    });
  }
});
