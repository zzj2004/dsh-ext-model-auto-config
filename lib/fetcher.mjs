const DEFAULT_REASONING_EFFORTS = {
  low: "low",
  medium: "medium",
  high: "high"
};

export function isBailianUrl(baseURL) {
  try {
    const u = new URL(baseURL);
    return (
      u.hostname.endsWith(".maas.aliyuncs.com") ||
      u.hostname.endsWith(".dashscope.aliyuncs.com") ||
      u.hostname === "dashscope.aliyuncs.com"
    );
  } catch {
    return false;
  }
}

export function normalizeBaseURL(input) {
  let url = String(input || "").trim().replace(/\/+$/, "");
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname.endsWith(".maas.aliyuncs.com") && (u.pathname === "" || u.pathname === "/")) {
      url = `${u.origin}/compatible-mode/v1`;
    }
  } catch {
    // leave as-is for validation
  }
  return url;
}

async function fetchJson(url, apiKey) {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    }
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`请求 ${url} 失败 (HTTP ${res.status}): ${text.slice(0, 300)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`接口 ${url} 返回了非 JSON 内容: ${text.slice(0, 200)}`);
  }
}

async function fetchBailianNativeModels(origin, apiKey) {
  const all = [];
  let page = 1;
  const pageSize = 100;
  while (page <= 20) {
    const url = `${origin}/api/v1/models?page_no=${page}&page_size=${pageSize}`;
    const json = await fetchJson(url, apiKey);
    const list = json?.output?.models || [];
    all.push(...list);
    const total = Number(json?.output?.total || 0);
    if (list.length < pageSize || (total > 0 && all.length >= total)) break;
    page++;
  }
  return all;
}

async function fetchOpenAICompatibleModels(baseURL, apiKey) {
  const clean = baseURL.replace(/\/+$/, "");
  const url = clean.endsWith("/models") ? clean : `${clean}/models`;
  const json = await fetchJson(url, apiKey);
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.models)) return json.models;
  return [];
}

/**
 * Heuristic capability inference for OpenAI-compatible gateways whose /models
 * endpoint only returns bare model IDs without rich metadata.
 */
function inferHeuristics(modelId) {
  const id = String(modelId || "").toLowerCase();
  const isNonChat = /(?:^|[-/_])(embed|embedding|rerank|whisper|tts|asr|speech|audio-only|dall-e|flux|wanx|stable-diffusion|moderation)(?:$|[-/_])/i.test(id);

  const supportsImage =
    !isNonChat &&
    /(?:vl|vision|omni|multimodal|gpt-4o|gpt-4\.1|gpt-5|claude-3|claude-4|gemini|qwen4|qwen3\.8|kimi-k3|glm-5\.4|glm-4v|step-5|minimax-m4|deepseek-v4\.1|sensenova-6\.[89])/i.test(id);

  const supportsReasoning =
    !isNonChat &&
    /(?:^|[-/_])(r1|o1|o3|o4|reasoner|thinking|qwq|qwen4|qwen3|deepseek-v4|glm-5|kimi-k3|minimax-m4|step-5|claude-3-7|claude-4|gemini-2\.5|gemini-3)/i.test(id);

  return {
    isChatModel: !isNonChat,
    supportsImage,
    supportsReasoning
  };
}

function mapBailianModel(raw, compatibleSet, existingIds) {
  const id = raw.model;
  const caps = Array.isArray(raw.capabilities) ? raw.capabilities : [];
  const reqMod = Array.isArray(raw.inference_metadata?.request_modality)
    ? raw.inference_metadata.request_modality
    : [];
  const resMod = Array.isArray(raw.inference_metadata?.response_modality)
    ? raw.inference_metadata.response_modality
    : [];
  const info = raw.model_info || {};

  const reqLower = reqMod.map((x) => String(x).toLowerCase());
  const resLower = resMod.map((x) => String(x).toLowerCase());
  const capsUpper = caps.map((x) => String(x).toUpperCase());

  const supportsImage = reqLower.includes("image") || capsUpper.includes("VU");
  const supportsVideo = reqLower.includes("video");
  const supportsAudio = reqLower.includes("audio");
  const supportsReasoning = capsUpper.includes("REASONING");
  const isChatModel =
    capsUpper.includes("TG") ||
    resLower.includes("text") ||
    compatibleSet.has(id);

  const contextWindow =
    Number(info.context_window) ||
    Number(info.max_input_tokens) ||
    null;

  const standardMaxOutput = Number(info.max_output_tokens) || null;
  const reasoningMaxOutput = Number(info.reasoning_max_output_tokens) || null;
  const maxTokens =
    Math.max(standardMaxOutput || 0, reasoningMaxOutput || 0) || null;

  const input = supportsImage ? ["text", "image"] : ["text"];
  const reasoningEfforts = supportsReasoning ? { ...DEFAULT_REASONING_EFFORTS } : null;

  return {
    id,
    name: id,
    displayName: raw.name || id,
    vendor: raw.provider || (id.includes("/") ? id.split("/")[0] : "other"),
    description: raw.description || "",
    contextWindow,
    maxTokens,
    standardMaxOutput,
    reasoningMaxOutput,
    input,
    supportsImage,
    supportsVideo,
    supportsAudio,
    supportsReasoning,
    reasoningEfforts,
    capabilities: caps,
    requestModality: reqMod,
    isChatModel,
    inCompatibleMode: compatibleSet.has(id),
    alreadyConfigured: existingIds.has(id),
    metadataSource: "bailian-native"
  };
}

function mapGenericOpenAIModel(raw, existingIds) {
  const id = raw.id || raw.model;
  const ctx =
    Number(raw.context_length) ||
    Number(raw.context_window) ||
    Number(raw.max_context_length) ||
    Number(raw.limit?.context) ||
    Number(raw.top_provider?.context_length) ||
    null;

  const maxOut =
    Number(raw.max_output_tokens) ||
    Number(raw.max_completion_tokens) ||
    Number(raw.limit?.output) ||
    Number(raw.top_provider?.max_completion_tokens) ||
    null;

  const modalities = [
    ...(Array.isArray(raw.architecture?.input_modalities) ? raw.architecture.input_modalities : []),
    ...(Array.isArray(raw.input_modalities) ? raw.input_modalities : []),
    ...(Array.isArray(raw.modalities) ? raw.modalities : []),
    ...(Array.isArray(raw.modalities?.input) ? raw.modalities.input : [])
  ].map((x) => String(x).toLowerCase());

  const supportedParams = Array.isArray(raw.supported_parameters)
    ? raw.supported_parameters.map((x) => String(x).toLowerCase())
    : [];

  const hasExplicitModality = modalities.length > 0;
  const hasExplicitReasoning =
    supportedParams.includes("reasoning") ||
    supportedParams.includes("reasoning_effort") ||
    typeof raw.reasoning === "boolean";

  const heur = inferHeuristics(id);
  const supportsImage = hasExplicitModality
    ? modalities.includes("image") || modalities.includes("vision")
    : heur.supportsImage;
  const supportsVideo = modalities.includes("video");
  const supportsReasoning = hasExplicitReasoning
    ? supportedParams.includes("reasoning") || supportedParams.includes("reasoning_effort") || Boolean(raw.reasoning)
    : heur.supportsReasoning;

  const hasExtended = Boolean(ctx || maxOut || hasExplicitModality || hasExplicitReasoning);

  return {
    id,
    name: id,
    displayName: raw.name || id,
    vendor: raw.owned_by && raw.owned_by !== "system" ? raw.owned_by : (id.includes("/") ? id.split("/")[0] : "other"),
    description: raw.description || "",
    contextWindow: ctx,
    maxTokens: maxOut,
    standardMaxOutput: maxOut,
    reasoningMaxOutput: null,
    input: supportsImage ? ["text", "image"] : ["text"],
    supportsImage,
    supportsVideo,
    supportsAudio: modalities.includes("audio"),
    supportsReasoning,
    reasoningEfforts: supportsReasoning ? { ...DEFAULT_REASONING_EFFORTS } : null,
    capabilities: [],
    requestModality: modalities,
    isChatModel: heur.isChatModel,
    inCompatibleMode: true,
    alreadyConfigured: existingIds.has(id),
    metadataSource: hasExtended ? "openai-extended" : (supportsImage || supportsReasoning ? "heuristic" : "openai-basic")
  };
}

export async function fetchEnrichedModels({ baseURL, apiKey, existingModelIds = [] }) {
  const normalizedUrl = normalizeBaseURL(baseURL);
  if (!normalizedUrl) throw new Error("Base URL 不能为空");
  if (!apiKey) throw new Error("API Key 不能为空");

  const existingIds = new Set(existingModelIds);
  const bailian = isBailianUrl(normalizedUrl);

  if (bailian) {
    const origin = new URL(normalizedUrl).origin;
    const [nativeModels, compatModels] = await Promise.all([
      fetchBailianNativeModels(origin, apiKey),
      fetchOpenAICompatibleModels(normalizedUrl, apiKey).catch(() => [])
    ]);

    const compatibleSet = new Set(compatModels.map((m) => m.id || m.model).filter(Boolean));
    const nativeById = new Map();
    for (const item of nativeModels) {
      if (item?.model) nativeById.set(item.model, item);
    }

    const result = [];
    const seen = new Set();

    for (const cm of compatModels) {
      const id = cm.id || cm.model;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const native = nativeById.get(id);
      if (native) {
        result.push(mapBailianModel(native, compatibleSet, existingIds));
      } else {
        result.push(mapGenericOpenAIModel(cm, existingIds));
      }
    }

    for (const id of existingIds) {
      if (!seen.has(id) && nativeById.has(id)) {
        seen.add(id);
        result.push(mapBailianModel(nativeById.get(id), compatibleSet, existingIds));
      }
    }

    result.sort((a, b) => {
      if (a.alreadyConfigured !== b.alreadyConfigured) return a.alreadyConfigured ? -1 : 1;
      if (a.isChatModel !== b.isChatModel) return a.isChatModel ? -1 : 1;
      return a.id.localeCompare(b.id);
    });

    return {
      source: "aliyun-bailian",
      normalizedBaseURL: normalizedUrl,
      totalCompatible: compatModels.length,
      totalNative: nativeModels.length,
      models: result
    };
  }

  const compatModels = await fetchOpenAICompatibleModels(normalizedUrl, apiKey);
  const result = compatModels
    .filter((m) => m && (m.id || m.model))
    .map((m) => mapGenericOpenAIModel(m, existingIds));

  result.sort((a, b) => {
    if (a.alreadyConfigured !== b.alreadyConfigured) return a.alreadyConfigured ? -1 : 1;
    if (a.isChatModel !== b.isChatModel) return a.isChatModel ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  return {
    source: "openai-compatible",
    normalizedBaseURL: normalizedUrl,
    totalCompatible: compatModels.length,
    totalNative: 0,
    models: result
  };
}
