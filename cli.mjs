import {
  readConfigSummary,
  resolveApiKey,
  generateUpdatedPatchYaml,
  applyConfig
} from "./lib/config.mjs";
import { fetchEnrichedModels, normalizeBaseURL } from "./lib/fetcher.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

function printHelp() {
  console.log(`
DeepSeek Harness 模型一键最强配置 CLI

用法:
  node cli.mjs --provider aliyun [--dry-run | --apply] [--all] [--levels 3|4]
  node cli.mjs --provider mybailian --url <BaseURL> --key <API_KEY> --apply [--all]

参数:
  --provider <id>    供应商 ID（例如 aliyun，必填）
  --url <baseURL>    Base URL（已有供应商可省略，自动从 cordis.patch.yml 读取）
  --key <apiKey>     API Key（已有供应商可省略，自动从 .credentials.yaml 读取）
  --env <envName>    自定义 API Key 环境变量名（默认 <PROVIDER>_API_KEY）
  --all              导入全部对话模型（默认仅更新当前已配置的模型；新供应商自动启用 --all）
  --levels <3|4>     推理等级档位：3=low/medium/high（默认），4=含 xhigh
  --dry-run          仅预览结果，不写入文件（默认）
  --apply            自动备份并写入 cordis.patch.yml（及 .credentials.yaml）
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h || !args.provider) {
    printHelp();
    process.exit(args.provider ? 0 : 1);
  }

  const providerId = String(args.provider).trim();
  const summary = readConfigSummary();
  const existing = summary.providers.find((p) => p.id === providerId);

  const baseURL = normalizeBaseURL(args.url || existing?.baseURL || "");
  const apiKeyEnv = String(
    args.env || existing?.apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`
  ).trim();
  const apiKey = (typeof args.key === "string" && args.key.trim()) || resolveApiKey(apiKeyEnv);

  if (!baseURL) throw new Error("缺少 --url，且在 cordis.patch.yml 中未找到该供应商");
  if (!apiKey) throw new Error(`缺少 --key，且在 .credentials.yaml 中未找到 ${apiKeyEnv}`);

  console.log(`正在拉取供应商「${providerId}」的模型元数据 (${baseURL})...`);
  const existingIds = existing ? existing.models.map((m) => m.id) : [];
  const fetched = await fetchEnrichedModels({ baseURL, apiKey, existingModelIds: existingIds });

  const useAll = Boolean(args.all) || existingIds.length === 0;
  const reasoningTemplate =
    String(args.levels) === "4"
      ? { low: "low", medium: "medium", high: "high", xhigh: "xhigh" }
      : { low: "low", medium: "medium", high: "high" };

  const selected = fetched.models
    .filter((m) => (useAll ? m.isChatModel : m.alreadyConfigured))
    .map((m) => ({
      id: m.id,
      name: m.id,
      contextWindow: m.contextWindow || undefined,
      input: m.supportsImage ? ["text", "image"] : ["text"],
      maxTokens: m.maxTokens || undefined,
      reasoningEfforts: m.supportsReasoning ? { ...reasoningTemplate } : undefined
    }));

  console.log(`来源: ${fetched.source} | 匹配到 ${selected.length} 个模型:\n`);
  console.table(
    selected.map((m) => ({
      id: m.id,
      contextWindow: m.contextWindow || "(default)",
      maxTokens: m.maxTokens || "(default)",
      input: m.input.join("+"),
      reasoning: m.reasoningEfforts ? Object.keys(m.reasoningEfforts).join("/") : "off"
    }))
  );

  if (args.apply) {
    const res = applyConfig({
      providerId,
      apiKeyEnv,
      baseURL,
      apiKey: typeof args.key === "string" ? args.key.trim() : "",
      models: selected
    });
    console.log(`\n✅ 已成功写入 ${res.patchPath}`);
    console.log(`📦 原配置已备份至: ${res.patchBackup}`);
    if (res.updatedKey) {
      console.log(`🔑 已更新密钥 ${res.apiKeyEnv}（原密钥文件备份至 ${res.credBackup}）`);
    }
  } else {
    const preview = generateUpdatedPatchYaml({
      providerId,
      apiKeyEnv,
      baseURL,
      models: selected
    });
    console.log("\n--- 预览即将写入的 YAML（加 --apply 参数才会真正写入）---\n");
    console.log(preview.providerPreview);
  }
}

main().catch((err) => {
  console.error("❌ 执行失败:", err.message || err);
  process.exit(1);
});
