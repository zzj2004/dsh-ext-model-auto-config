import {
  readConfigSummary,
  resolveApiKey,
  generateUpdatedPatchYaml,
  applyConfig,
  createBackup
} from "./lib/config.mjs";
import { fetchEnrichedModels, normalizeBaseURL } from "./lib/fetcher.mjs";

/**
 * DeepSeek Harness 原生 Cordis 插件宿主入口（零端口占用）
 * 通过 DSH 原生 ctx.connection.fetch.register 挂载精确路由 /api/model-auto-config：
 * - 桌面端 (Electron) 直接走原生 IPC 桥接，不监听任何本地端口
 * - Web 宿主模式下复用 DSH 同源连接与所有权鉴权
 */
export const name = "dsh-model-auto-config";
export const ROUTE_PATH = "/api/model-auto-config";

function jsonResponse(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export async function dispatchAction(body = {}) {
  const action = String(body?.action || "");

  if (action === "config") {
    return { status: 200, data: readConfigSummary() };
  }

  if (action === "fetch-models") {
    const { providerId, baseURL, apiKey, apiKeyEnv } = body;
    const summary = readConfigSummary();
    const existingProvider = summary.providers.find((p) => p.id === providerId);
    const resolvedUrl = normalizeBaseURL(baseURL || existingProvider?.baseURL || "");
    const envName = apiKeyEnv || existingProvider?.apiKeyEnv || "";
    const resolvedKey = (apiKey && apiKey.trim()) || resolveApiKey(envName);

    if (!resolvedUrl) {
      return { status: 400, data: { error: "请先填写 Base URL" } };
    }
    if (!resolvedKey) {
      return {
        status: 400,
        data: {
          error: `未找到 API Key（请填写 API Key，或确认 .credentials.yaml 中存在 ${envName || "对应密钥"}）`
        }
      };
    }

    const existingModelIds = existingProvider ? existingProvider.models.map((m) => m.id) : [];
    const data = await fetchEnrichedModels({
      baseURL: resolvedUrl,
      apiKey: resolvedKey,
      existingModelIds
    });
    return { status: 200, data };
  }

  if (action === "preview") {
    const { providerId, apiKeyEnv, api, baseURL, models, isBuiltinCatalog } = body;
    const envName = (apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`).trim();
    const resolvedApi = api || (isBuiltinCatalog ? "" : "openai-completions");
    const result = generateUpdatedPatchYaml({
      providerId,
      apiKeyEnv: envName,
      api: resolvedApi,
      baseURL: baseURL ? normalizeBaseURL(baseURL) : "",
      models: Array.isArray(models) ? models : []
    });
    return { status: 200, data: result };
  }

  if (action === "backup") {
    const result = createBackup({ includeCreds: Boolean(body?.includeCreds) });
    return { status: 200, data: result };
  }

  if (action === "apply") {
    const { providerId, apiKeyEnv, api, baseURL, apiKey, models, isBuiltinCatalog } = body;
    const result = applyConfig({
      providerId,
      apiKeyEnv,
      api,
      baseURL: baseURL ? normalizeBaseURL(baseURL) : "",
      apiKey,
      models: Array.isArray(models) ? models : [],
      isBuiltinCatalog: Boolean(isBuiltinCatalog)
    });
    return { status: 200, data: result };
  }

  return { status: 400, data: { error: `未知操作: ${action || "(空)"}` } };
}

export function apply(ctx) {
  if (typeof ctx?.inject !== "function") return;

  ctx.inject(["connection"], (connCtx) => {
    if (typeof connCtx?.connection?.fetch?.register !== "function") return;
    connCtx.effect(
      () =>
        connCtx.connection.fetch.register({
          path: ROUTE_PATH,
          methods: ["POST"],
          requestBody: "buffered",
          fetch: async (request) => {
            try {
              const body = await request.json().catch(() => ({}));
              const res = await dispatchAction(body);
              return jsonResponse(res.status, res.data);
            } catch (err) {
              return jsonResponse(500, { error: err?.message || String(err) });
            }
          }
        }),
      `model-auto-config: ${ROUTE_PATH}`
    );
    connCtx.logger?.info?.(`[model-auto-config] Native zero-port route ready at ${ROUTE_PATH}`);
  });
}
