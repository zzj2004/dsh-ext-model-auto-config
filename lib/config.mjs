import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_DIR = path.resolve(__dirname, "..");
export const BACKUP_DIR = path.join(PROJECT_DIR, "backups");

export const DSH_DIR = path.join(os.homedir(), ".dsh");
export const PATCH_PATH = path.join(DSH_DIR, "profiles", "desktop", "cordis.patch.yml");
export const CRED_PATH = path.join(DSH_DIR, ".credentials.yaml");

function maskSecret(secret) {
  if (!secret || typeof secret !== "string") return "";
  if (secret.length <= 8) return "****";
  return `${secret.slice(0, 5)}****${secret.slice(-4)}`;
}

export function readCredentialsRaw() {
  if (!fs.existsSync(CRED_PATH)) return {};
  const text = fs.readFileSync(CRED_PATH, "utf8");
  return YAML.parse(text) || {};
}

export function resolveApiKey(apiKeyEnv) {
  if (!apiKeyEnv) return null;
  const cred = readCredentialsRaw();
  const fromRefs = cred?.refs?.[apiKeyEnv];
  if (typeof fromRefs === "string" && fromRefs.trim()) return fromRefs.trim();
  const fromEnv = process.env[apiKeyEnv];
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();
  return null;
}

export function readConfigSummary() {
  const exists = fs.existsSync(PATCH_PATH);
  if (!exists) {
    return {
      patchPath: PATCH_PATH,
      credPath: CRED_PATH,
      exists: false,
      providers: []
    };
  }

  const raw = fs.readFileSync(PATCH_PATH, "utf8");
  const parsed = YAML.parse(raw) || [];
  const cred = readCredentialsRaw();
  const refs = cred?.refs || {};

  const llmEntry = Array.isArray(parsed)
    ? parsed.find((item) => item && item.id === "llm-pi-ai")
    : null;

  const providersObj = llmEntry?.config?.providers || {};
  const providers = Object.entries(providersObj).map(([providerId, cfg]) => {
    const envName = cfg?.apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`;
    const secretVal = refs[envName] || process.env[envName] || "";
    return {
      id: providerId,
      apiKeyEnv: envName,
      api: cfg?.api || "",
      baseURL: cfg?.baseURL || "",
      hasKey: Boolean(secretVal),
      maskedKey: maskSecret(secretVal),
      models: Array.isArray(cfg?.models) ? cfg.models : []
    };
  });

  return {
    patchPath: PATCH_PATH,
    credPath: CRED_PATH,
    exists: true,
    providers
  };
}

export function buildModelEntry(m) {
  const entry = {
    id: String(m.id),
    name: String(m.name || m.id)
  };

  const ctx = Number(m.contextWindow);
  if (Number.isFinite(ctx) && ctx > 0) {
    entry.contextWindow = Math.round(ctx);
  }

  if (Array.isArray(m.input) && m.input.length > 0) {
    const normalized = Array.from(
      new Set(m.input.map((x) => String(x).toLowerCase()).filter((x) => x === "text" || x === "image"))
    );
    if (normalized.length > 0) {
      entry.input = normalized;
    }
  }

  const maxOut = Number(m.maxTokens);
  if (Number.isFinite(maxOut) && maxOut > 0) {
    entry.maxTokens = Math.round(maxOut);
  }

  if (m.reasoningEfforts && typeof m.reasoningEfforts === "object") {
    const cleaned = {};
    for (const [k, v] of Object.entries(m.reasoningEfforts)) {
      if (k && v) cleaned[String(k)] = String(v);
    }
    if (Object.keys(cleaned).length > 0) {
      entry.reasoningEfforts = cleaned;
    }
  }

  return entry;
}

export function generateUpdatedPatchYaml({ providerId, apiKeyEnv, api, baseURL, models }) {
  if (!fs.existsSync(PATCH_PATH)) {
    throw new Error(`未找到配置文件: ${PATCH_PATH}`);
  }
  const raw = fs.readFileSync(PATCH_PATH, "utf8");
  const doc = YAML.parseDocument(raw);

  if (!YAML.isSeq(doc.contents)) {
    throw new Error("cordis.patch.yml 顶层结构不是 YAML 数组，无法安全修改");
  }

  const seq = doc.contents;
  let llmNode = null;
  for (const item of seq.items) {
    if (item && typeof item.get === "function" && item.get("id") === "llm-pi-ai") {
      llmNode = item;
      break;
    }
  }

  const normalizedModels = models.map(buildModelEntry);
  const providerData = {};
  if (apiKeyEnv) providerData.apiKeyEnv = apiKeyEnv;
  if (api) providerData.api = api;
  if (baseURL) providerData.baseURL = baseURL;
  providerData.models = normalizedModels;

  if (!llmNode) {
    seq.add(
      doc.createNode({
        id: "llm-pi-ai",
        config: {
          providers: {
            [providerId]: providerData
          }
        }
      })
    );
  } else {
    if (!llmNode.has("config")) {
      llmNode.set("config", doc.createNode({ providers: {} }));
    }
    const configNode = llmNode.get("config", true);
    if (!configNode.has("providers")) {
      configNode.set("providers", doc.createNode({}));
    }
    const providersNode = configNode.get("providers", true);
    providersNode.set(providerId, doc.createNode(providerData));
  }

  const yamlText = doc.toString({ lineWidth: 0 });
  const providerPreview = YAML.stringify({ [providerId]: providerData }, { lineWidth: 0 });
  return { yamlText, providerPreview, modelCount: normalizedModels.length };
}

function makeTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function createBackup({ includeCreds = false } = {}) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const ts = makeTimestamp();
  let patchBackup = null;
  let credBackup = null;
  if (fs.existsSync(PATCH_PATH)) {
    patchBackup = path.join(BACKUP_DIR, `cordis.patch.${ts}.yml`);
    fs.copyFileSync(PATCH_PATH, patchBackup);
  }
  if (includeCreds && fs.existsSync(CRED_PATH)) {
    credBackup = path.join(BACKUP_DIR, `.credentials.${ts}.yaml`);
    fs.copyFileSync(CRED_PATH, credBackup);
  }
  return { patchBackup, credBackup };
}

export function applyConfig({ providerId, apiKeyEnv, api, baseURL, apiKey, models, isBuiltinCatalog = false }) {
  if (!providerId || !/^[a-zA-Z0-9_-]+$/.test(providerId)) {
    throw new Error("供应商 ID 仅允许字母、数字、下划线和连字符");
  }
  const cleanUrl = baseURL ? baseURL.trim().replace(/\/+$/, "") : "";
  if (!cleanUrl && !isBuiltinCatalog) {
    throw new Error("请提供有效的 Base URL");
  }
  const envName = (apiKeyEnv || `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`).trim();
  const resolvedApi = api || (isBuiltinCatalog ? "" : "openai-completions");

  const { yamlText, providerPreview, modelCount } = generateUpdatedPatchYaml({
    providerId,
    apiKeyEnv: envName,
    api: resolvedApi,
    baseURL: cleanUrl,
    models
  });

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const ts = makeTimestamp();

  const patchBackup = path.join(BACKUP_DIR, `cordis.patch.${ts}.yml`);
  fs.copyFileSync(PATCH_PATH, patchBackup);
  fs.writeFileSync(PATCH_PATH, yamlText, "utf8");

  let credBackup = null;
  let updatedKey = false;
  if (apiKey && typeof apiKey === "string" && apiKey.trim()) {
    if (fs.existsSync(CRED_PATH)) {
      credBackup = path.join(BACKUP_DIR, `.credentials.${ts}.yaml`);
      fs.copyFileSync(CRED_PATH, credBackup);
      const credRaw = fs.readFileSync(CRED_PATH, "utf8");
      const credDoc = YAML.parseDocument(credRaw);
      if (!credDoc.has("refs")) {
        credDoc.set("refs", credDoc.createNode({}));
      }
      const refsNode = credDoc.get("refs", true);
      refsNode.set(envName, apiKey.trim());
      fs.writeFileSync(CRED_PATH, credDoc.toString({ lineWidth: 0 }), "utf8");
    } else {
      const credText = YAML.stringify({ version: 1, refs: { [envName]: apiKey.trim() } }, { lineWidth: 0 });
      fs.writeFileSync(CRED_PATH, credText, "utf8");
    }
    updatedKey = true;
  }

  return {
    patchPath: PATCH_PATH,
    patchBackup,
    credPath: CRED_PATH,
    credBackup,
    updatedKey,
    providerId,
    apiKeyEnv: envName,
    modelCount,
    providerPreview
  };
}
