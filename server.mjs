import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { exec } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  readConfigSummary,
  resolveApiKey,
  generateUpdatedPatchYaml,
  applyConfig,
  createBackup
} from "./lib/config.mjs";
import { fetchEnrichedModels, normalizeBaseURL } from "./lib/fetcher.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
export const DEFAULT_PORT = Number(process.env.DSH_MODEL_CONFIG_PORT || process.env.PORT || 3847);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("请求体不是合法的 JSON"));
      }
    });
    req.on("error", reject);
  });
}

export async function handleApiRequest(pathname, method, body = {}) {
  if (method === "GET" && pathname === "/api/config") {
    return { status: 200, data: readConfigSummary() };
  }

  if (method === "POST" && pathname === "/api/fetch-models") {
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

  if (method === "POST" && pathname === "/api/preview") {
    const { providerId, apiKeyEnv, api, baseURL, models } = body;
    const envName = (apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`).trim();
    const result = generateUpdatedPatchYaml({
      providerId,
      apiKeyEnv: envName,
      api: api || "openai-completions",
      baseURL: normalizeBaseURL(baseURL),
      models: Array.isArray(models) ? models : []
    });
    return { status: 200, data: result };
  }

  if (method === "POST" && pathname === "/api/backup") {
    const result = createBackup({ includeCreds: Boolean(body?.includeCreds) });
    return { status: 200, data: result };
  }

  if (method === "POST" && pathname === "/api/apply") {
    const { providerId, apiKeyEnv, api, baseURL, apiKey, models } = body;
    const result = applyConfig({
      providerId,
      apiKeyEnv,
      api: api || "openai-completions",
      baseURL: normalizeBaseURL(baseURL),
      apiKey,
      models: Array.isArray(models) ? models : []
    });
    return { status: 200, data: result };
  }

  return null;
}

export function createAppServer(port = DEFAULT_PORT) {
  return http.createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, CORS_HEADERS);
        return res.end();
      }

      const urlObj = new URL(req.url, `http://127.0.0.1:${port}`);
      const pathname = urlObj.pathname;

      if (pathname.startsWith("/api/")) {
        const body = req.method === "POST" ? await readJsonBody(req) : {};
        const handled = await handleApiRequest(pathname, req.method, body);
        if (handled) {
          return sendJson(res, handled.status, handled.data);
        }
      }

      if (req.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
        const html = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end(html);
      }

      sendJson(res, 404, { error: "Not Found" });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || String(err) });
    }
  });
}

function openBrowser(url) {
  if (process.platform === "win32") exec(`start "" "${url}"`);
  else if (process.platform === "darwin") exec(`open "${url}"`);
  else exec(`xdg-open "${url}"`);
}

export function startServer({ port = DEFAULT_PORT, open = false, quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    const server = createAppServer(port);
    server.on("error", (err) => reject(err));
    server.listen(port, "127.0.0.1", () => {
      const url = `http://127.0.0.1:${port}`;
      if (!quiet) {
        console.log(`\n==================================================`);
        console.log(`  DeepSeek Harness 模型一键最强配置工具已启动`);
        console.log(`  访问地址: ${url}`);
        console.log(`  按 Ctrl+C 退出服务`);
        console.log(`==================================================\n`);
      }
      if (open) {
        openBrowser(url);
      }
      resolve({
        url,
        port,
        server,
        close: () => new Promise((r) => server.close(() => r()))
      });
    });
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  startServer({
    port: DEFAULT_PORT,
    open: process.argv.includes("--open"),
    quiet: false
  }).catch((err) => {
    console.error("启动失败:", err.message || err);
    process.exit(1);
  });
}
