window.__ModuleLoader__.load({
  id: "@dsh-ext/model-auto-config",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const React = require("react");
    const primitives = require("@deepseek-ai/dsh-client-ui-primitives/client");

    const h = React.createElement;
    const { useState, useEffect, useCallback, useMemo } = React;
    const { Button, Modal } = primitives;

    const ROUTE_PATH = "/api/model-auto-config";
    const STYLE_ID = "dsh-model-auto-config-native-styles";

    function ensureStyles() {
      if (typeof document === "undefined") return;
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = `
        .dsh-mac-footer-card {
          margin-top: 14px;
          padding: 14px 16px;
          border-radius: 12px;
          border: 1px solid var(--dsw-alias-border-1, rgba(128, 128, 128, 0.22));
          background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.05));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }
        .dsh-mac-footer-info {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 220px;
          flex: 1;
        }
        .dsh-mac-footer-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--dsw-alias-text-1, inherit);
        }
        .dsh-mac-footer-desc {
          font-size: 12px;
          color: var(--dsw-alias-text-2, #64748b);
          line-height: 1.45;
        }
        .dsh-mac-card-bar {
          margin: 8px 0 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 8px 12px;
          border-radius: 10px;
          border: 1px dashed var(--dsw-alias-border-1, rgba(128, 128, 128, 0.25));
          background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.04));
        }
        .dsh-mac-card-bar-text {
          font-size: 12px;
          color: var(--dsw-alias-text-2, #64748b);
          flex: 1;
          min-width: 0;
          line-height: 1.45;
        }
        .dsh-mac-nowrap-btn {
          white-space: nowrap !important;
          flex-shrink: 0 !important;
        }
        .dsh-mac-modal {
          width: min(980px, 92vw) !important;
          max-width: 980px !important;
        }
        .dsh-mac-modal-body {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-height: 68vh;
          overflow-y: auto;
          padding-right: 2px;
        }
        .dsh-mac-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
          gap: 10px;
        }
        .dsh-mac-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .dsh-mac-field-wide {
          grid-column: span 2;
        }
        @media (max-width: 680px) {
          .dsh-mac-field-wide { grid-column: span 1; }
        }
        .dsh-mac-label {
          font-size: 12px;
          font-weight: 600;
          color: var(--dsw-alias-text-2, #64748b);
        }
        .dsh-mac-input, .dsh-mac-select {
          width: 100%;
          box-sizing: border-box;
          padding: 7px 10px;
          border-radius: 8px;
          border: 1px solid var(--dsw-alias-border-1, rgba(128, 128, 128, 0.28));
          background: var(--dsw-alias-bg-layer-1, transparent);
          color: var(--dsw-alias-text-1, inherit);
          font-size: 13px;
          outline: none;
        }
        .dsh-mac-input:focus, .dsh-mac-select:focus {
          border-color: var(--dsw-alias-brand-primary, #2563eb);
        }
        .dsh-mac-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .dsh-mac-between {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }
        .dsh-mac-alert {
          padding: 9px 12px;
          border-radius: 8px;
          font-size: 12.5px;
          line-height: 1.5;
        }
        .dsh-mac-alert-ok {
          background: rgba(16, 185, 129, 0.12);
          border: 1px solid rgba(16, 185, 129, 0.35);
          color: var(--dsw-alias-text-1, #065f46);
        }
        .dsh-mac-alert-err {
          background: rgba(239, 68, 68, 0.12);
          border: 1px solid rgba(239, 68, 68, 0.35);
          color: var(--dsw-alias-text-1, #991b1b);
        }
        .dsh-mac-stats {
          display: flex;
          gap: 14px;
          font-size: 12px;
          color: var(--dsw-alias-text-2, #64748b);
          flex-wrap: wrap;
        }
        .dsh-mac-stats strong {
          color: var(--dsw-alias-text-1, inherit);
        }
        .dsh-mac-table-wrap {
          border: 1px solid var(--dsw-alias-border-1, rgba(128, 128, 128, 0.22));
          border-radius: 10px;
          overflow: auto;
          max-height: 330px;
        }
        .dsh-mac-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12.5px;
        }
        .dsh-mac-table th, .dsh-mac-table td {
          padding: 7px 9px;
          border-bottom: 1px solid var(--dsw-alias-border-1, rgba(128, 128, 128, 0.16));
          text-align: left;
          vertical-align: middle;
        }
        .dsh-mac-table th {
          position: sticky;
          top: 0;
          z-index: 1;
          background: var(--dsw-alias-bg-layer-2, #f8fafc);
          color: var(--dsw-alias-text-2, #64748b);
          font-size: 11.5px;
          font-weight: 600;
          white-space: nowrap;
        }
        .dsh-mac-table tr:last-child td { border-bottom: none; }
        .dsh-mac-table tr.is-selected {
          background: rgba(37, 99, 235, 0.06);
        }
        .dsh-mac-model-id {
          font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
          font-weight: 600;
          font-size: 12.5px;
          word-break: break-all;
        }
        .dsh-mac-badges {
          display: flex;
          gap: 4px;
          margin-top: 3px;
          flex-wrap: wrap;
        }
        .dsh-mac-badge {
          display: inline-block;
          padding: 1px 6px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 600;
        }
        .dsh-mac-badge-exist { background: rgba(245, 158, 11, 0.16); color: #b45309; }
        .dsh-mac-badge-img { background: rgba(79, 70, 229, 0.15); color: #4338ca; }
        .dsh-mac-badge-reason { background: rgba(16, 185, 129, 0.15); color: #15803d; }
        .dsh-mac-badge-heur { background: rgba(234, 88, 12, 0.14); color: #c2410c; }
        .dsh-mac-badge-muted { background: rgba(148, 163, 184, 0.18); color: var(--dsw-alias-text-2, #475569); }
        .dsh-mac-num {
          width: 92px;
          padding: 4px 6px;
          font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
          font-size: 12px;
        }
        .dsh-mac-human {
          font-size: 11px;
          color: var(--dsw-alias-text-2, #64748b);
          min-width: 38px;
          display: inline-block;
        }
        .dsh-mac-check {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          cursor: pointer;
          user-select: none;
        }
        .dsh-mac-preview {
          margin: 0;
          padding: 10px 12px;
          border-radius: 8px;
          background: rgba(15, 23, 42, 0.92);
          color: #e2e8f0;
          font-size: 11.5px;
          font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
          max-height: 220px;
          overflow: auto;
          white-space: pre;
        }
      `;
      document.head.appendChild(style);
    }

    async function callHostApi(action, payload) {
      const transportFetch =
        (typeof globalThis !== "undefined" &&
          globalThis.__DSH_TRANSPORT__ &&
          typeof globalThis.__DSH_TRANSPORT__.fetch === "function" &&
          globalThis.__DSH_TRANSPORT__.fetch) ||
        globalThis.fetch.bind(globalThis);

      const res = await transportFetch(ROUTE_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(payload || {}) })
      });
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`宿主接口返回了非 JSON 内容 (HTTP ${res.status})`);
      }
      if (!res.ok) {
        throw new Error(json?.error || `请求失败 (HTTP ${res.status})`);
      }
      return json;
    }

    function isBailianUrl(url) {
      try {
        const u = new URL(url);
        return (
          u.hostname.endsWith(".maas.aliyuncs.com") ||
          u.hostname.endsWith(".dashscope.aliyuncs.com") ||
          u.hostname === "dashscope.aliyuncs.com"
        );
      } catch {
        return false;
      }
    }

    function inferClientHeuristics(modelId) {
      const id = String(modelId || "").toLowerCase();
      const isNonChat = /(?:^|[-/_])(embed|embedding|rerank|whisper|tts|asr|speech|dall-e|flux|wanx|moderation)(?:$|[-/_])/i.test(id);
      const supportsImage =
        !isNonChat &&
        /(?:vl|vision|omni|multimodal|gpt-4o|gpt-4\.1|gpt-5|claude-3|claude-4|gemini|qwen4|qwen3\.8|kimi-k3|glm-5\.4|glm-4v|step-5|minimax-m[34]|deepseek-v4\.1|sensenova-6\.[89])/i.test(id);
      const supportsReasoning =
        !isNonChat &&
        /(?:^|[-/_])(r1|o1|o3|o4|reasoner|thinking|qwq|qwen4|qwen3|deepseek-v4|glm-5|kimi-k3|minimax-m2\.|minimax-m[34]|step-5|claude-3-7|claude-4|gemini-2\.5|gemini-3|gpt-5)/i.test(id);
      return { isChatModel: !isNonChat, supportsImage, supportsReasoning };
    }

    function fmtTokens(n) {
      const v = Number(n);
      if (!Number.isFinite(v) || v <= 0) return "默认";
      if (v >= 1000000) {
        const m = v % 1024 === 0 && v / 1048576 >= 0.95 ? v / 1048576 : v / 1000000;
        return `${m.toFixed(1).replace(/\.0$/, "")}M`;
      }
      if (v >= 1000) return `${Math.round(v / 1024)}K`;
      return String(v);
    }

    function makeReasoningTemplate(preset) {
      return preset === "4"
        ? { low: "low", medium: "medium", high: "high", xhigh: "xhigh" }
        : { low: "low", medium: "medium", high: "high" };
    }

    function buildModelProfile(m) {
      const entry = { id: String(m.id), name: String(m.id) };
      const ctx = Number(m.contextWindow);
      if (Number.isFinite(ctx) && ctx > 0) entry.contextWindow = Math.round(ctx);
      entry.input = m.imageEnabled ? ["text", "image"] : ["text"];
      const maxOut = Number(m.maxTokens);
      if (Number.isFinite(maxOut) && maxOut > 0) entry.maxTokens = Math.round(maxOut);
      if (m.reasoningEnabled && m.reasoningEfforts && Object.keys(m.reasoningEfforts).length > 0) {
        entry.reasoningEfforts = { ...m.reasoningEfforts };
      }
      return entry;
    }

    function AutoConfigModal({ open, onClose, ctx, initialProviderId, autoFetchOnOpen }) {
      const [configData, setConfigData] = useState(null);
      const [catalogProviders, setCatalogProviders] = useState([]);
      const [selectedProviderKey, setSelectedProviderKey] = useState("");
      const [providerId, setProviderId] = useState("");
      const [providerApi, setProviderApi] = useState("");
      const [isBuiltinCatalog, setIsBuiltinCatalog] = useState(false);
      const [defaultBaseURL, setDefaultBaseURL] = useState("");
      const [apiKeyEnv, setApiKeyEnv] = useState("");
      const [baseURL, setBaseURL] = useState("");
      const [apiKey, setApiKey] = useState("");
      const [keyHint, setKeyHint] = useState("");
      const [reasoningPreset, setReasoningPreset] = useState("3");

      const [models, setModels] = useState([]);
      const [selectedIds, setSelectedIds] = useState(() => new Set());
      const [sourceLabel, setSourceLabel] = useState("");
      const [search, setSearch] = useState("");
      const [vendorFilter, setVendorFilter] = useState("");
      const [onlySelected, setOnlySelected] = useState(false);

      const [fetching, setFetching] = useState(false);
      const [applying, setApplying] = useState(false);
      const [previewYaml, setPreviewYaml] = useState("");
      const [showPreview, setShowPreview] = useState(false);
      const [alert, setAlert] = useState(null);

      const applyProviderSelection = useCallback((providers, catalogList, targetId) => {
        const found = (providers || []).find((p) => p.id === targetId);
        const cat = (catalogList || []).find((c) => c.provider === targetId);
        const builtin = Boolean(cat && !cat.declared);

        if (found) {
          setSelectedProviderKey(found.id);
          setProviderId(found.id);
          setProviderApi(found.api || "");
          setIsBuiltinCatalog(builtin);
          setDefaultBaseURL(cat?.defaultBaseURL || "");
          setApiKeyEnv(found.apiKeyEnv || "");
          setBaseURL(found.baseURL || "");
          setApiKey("");
          setKeyHint(found.hasKey ? `已保存 ${found.maskedKey}，留空自动复用` : "未检测到密钥，请填写");
          return { found, cat, builtin };
        }
        if (cat) {
          const defaultEnv = `${cat.provider.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`;
          setSelectedProviderKey(cat.provider);
          setProviderId(cat.provider);
          setProviderApi("");
          setIsBuiltinCatalog(builtin);
          setDefaultBaseURL(cat.defaultBaseURL || "");
          setApiKeyEnv(defaultEnv);
          setBaseURL("");
          setApiKey("");
          setKeyHint("DSH 内置目录供应商，请填写对应 API Key");
          return { found: null, cat, builtin };
        }
        setSelectedProviderKey("__new__");
        setProviderId(targetId && targetId !== "__new__" ? targetId : "");
        setProviderApi("");
        setIsBuiltinCatalog(false);
        setDefaultBaseURL("");
        setApiKeyEnv("");
        setBaseURL("");
        setApiKey("");
        setKeyHint("新增供应商请填写 API Key");
        return { found: null, cat: null, builtin: false };
      }, []);

      const doFetchModels = useCallback(async (override) => {
        setAlert(null);
        setShowPreview(false);
        setFetching(true);
        try {
          const pId = (override?.providerId ?? providerId).trim();
          const pUrl = (override?.baseURL ?? baseURL).trim();
          const pKey = (override?.apiKey ?? apiKey).trim();
          const pEnv = (override?.apiKeyEnv ?? apiKeyEnv).trim();
          const pApi = (override?.providerApi ?? providerApi).trim();
          const builtin = override?.isBuiltinCatalog ?? isBuiltinCatalog;
          const defUrl = (override?.defaultBaseURL ?? defaultBaseURL).trim();
          const preset = override?.reasoningPreset ?? reasoningPreset;
          const tpl = makeReasoningTemplate(preset);

          const existingProviders = override?.existingProviders ?? (configData?.providers || []);
          const existingP = existingProviders.find((p) => p.id === pId);
          const existingIdSet = new Set((existingP?.models || []).map((m) => m.id));

          // 1. If using a DSH built-in catalog provider (and not overriding to an Aliyun Bailian URL),
          //    query DSH's native remote.llm.discoverModels first (no Base URL required!).
          const useBuiltinCatalog =
            builtin &&
            !isBailianUrl(pUrl || defUrl) &&
            ctx?.remote?.llm &&
            typeof ctx.remote.llm.discoverModels === "function";

          if (useBuiltinCatalog) {
            const discRes = await ctx.remote.llm.discoverModels("llm-pi-ai", {
              provider: pId,
              ...(pUrl ? { baseURL: pUrl } : {}),
              ...(pApi ? { api: pApi } : {}),
              ...(pKey ? { apiKey: pKey } : {})
            });

            if (discRes?.ok && Array.isArray(discRes.value) && discRes.value.length > 0) {
              const enriched = discRes.value.map((raw) => {
                const heur = inferClientHeuristics(raw.id);
                const hasModalities = Array.isArray(raw.inputModalities) && raw.inputModalities.length > 0;
                const supportsImage = hasModalities
                  ? raw.inputModalities.includes("image")
                  : heur.supportsImage;
                const supportsReasoning = heur.supportsReasoning;
                return {
                  id: raw.id,
                  name: raw.id,
                  displayName: raw.name || raw.id,
                  vendor: pId,
                  contextWindow: Number(raw.contextWindow) || null,
                  maxTokens: Number(raw.maxTokens) || null,
                  supportsImage,
                  supportsVideo: false,
                  supportsReasoning,
                  imageEnabled: Boolean(supportsImage),
                  reasoningEnabled: Boolean(supportsReasoning),
                  reasoningEfforts: supportsReasoning ? { ...tpl } : null,
                  isChatModel: heur.isChatModel,
                  alreadyConfigured: existingIdSet.has(raw.id),
                  metadataSource: "dsh-catalog"
                };
              });

              enriched.sort((a, b) => {
                if (a.alreadyConfigured !== b.alreadyConfigured) return a.alreadyConfigured ? -1 : 1;
                return a.id.localeCompare(b.id);
              });

              setModels(enriched);
              const nextSel = new Set();
              const hasExisting = enriched.some((m) => m.alreadyConfigured);
              for (const m of enriched) {
                if (hasExisting ? m.alreadyConfigured : m.isChatModel) nextSel.add(m.id);
              }
              setSelectedIds(nextSel);
              setSourceLabel(
                `已直接读取 DSH 内置官方目录「${pId}」（共 ${enriched.length} 个模型，无需填写 URL；已自动补齐推理等级与多模态能力）`
              );
              return;
            }
          }

          // 2. Otherwise use Host fetcher (Bailian native /api/v1/models or OpenAI-compatible /models)
          const effectiveUrl = pUrl || defUrl;
          const data = await callHostApi("fetch-models", {
            providerId: pId,
            baseURL: effectiveUrl,
            apiKey: pKey,
            apiKeyEnv: pEnv
          });

          if (data.normalizedBaseURL && !builtin) setBaseURL(data.normalizedBaseURL);
          const enriched = (data.models || []).map((m) => ({
            ...m,
            imageEnabled: Boolean(m.supportsImage),
            reasoningEnabled: Boolean(m.supportsReasoning),
            reasoningEfforts: m.supportsReasoning ? { ...tpl } : null
          }));
          setModels(enriched);

          const nextSel = new Set();
          const hasExisting = enriched.some((m) => m.alreadyConfigured);
          for (const m of enriched) {
            if (hasExisting ? m.alreadyConfigured : m.isChatModel) {
              nextSel.add(m.id);
            }
          }
          setSelectedIds(nextSel);
          setSourceLabel(
            data.source === "aliyun-bailian"
              ? `已对接阿里云百炼官方元数据（兼容接口 ${data.totalCompatible} 个，官方元数据 ${data.totalNative} 个）`
              : `已通过 OpenAI 兼容接口获取 ${enriched.length} 个模型（含智能能力识别）`
          );
        } catch (err) {
          setAlert({ type: "err", text: err?.message || String(err) });
        } finally {
          setFetching(false);
        }
      }, [providerId, baseURL, apiKey, apiKeyEnv, providerApi, isBuiltinCatalog, defaultBaseURL, reasoningPreset, configData, ctx]);

      useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setAlert(null);
        setShowPreview(false);
        setModels([]);
        setSelectedIds(new Set());
        setSourceLabel("");
        setSearch("");
        setVendorFilter("");
        setOnlySelected(false);

        (async () => {
          try {
            const [summary, catalogRes] = await Promise.all([
              callHostApi("config"),
              ctx?.remote?.llm && typeof ctx.remote.llm.listConfigurableProviders === "function"
                ? ctx.remote.llm.listConfigurableProviders().catch(() => null)
                : Promise.resolve(null)
            ]);
            if (cancelled) return;
            const catalogList =
              catalogRes?.ok && Array.isArray(catalogRes.value)
                ? catalogRes.value.filter((c) => c && c.settingsNs === "llm-pi-ai")
                : [];
            setConfigData(summary);
            setCatalogProviders(catalogList);

            const providers = summary.providers || [];
            const preferredId =
              initialProviderId ||
              (providers.find((p) => p.id === "aliyun") ? "aliyun" : providers[0]?.id) ||
              "__new__";
            const { found, cat, builtin } = applyProviderSelection(providers, catalogList, preferredId);

            const canAutoFetch =
              autoFetchOnOpen &&
              found &&
              (builtin || (found.baseURL && found.hasKey));

            if (canAutoFetch) {
              await doFetchModels({
                providerId: found.id,
                baseURL: found.baseURL || "",
                apiKey: "",
                apiKeyEnv: found.apiKeyEnv || "",
                providerApi: found.api || "",
                isBuiltinCatalog: builtin,
                defaultBaseURL: cat?.defaultBaseURL || "",
                reasoningPreset: "3",
                existingProviders: providers
              });
            }
          } catch (err) {
            if (!cancelled) {
              setAlert({ type: "err", text: err?.message || String(err) });
            }
          }
        })();

        return () => { cancelled = true; };
      }, [open, initialProviderId, autoFetchOnOpen, applyProviderSelection, ctx]);

      const vendors = useMemo(() => {
        return Array.from(new Set(models.map((m) => m.vendor).filter(Boolean))).sort();
      }, [models]);

      const filteredModels = useMemo(() => {
        const q = search.trim().toLowerCase();
        return models.filter((m) => {
          if (onlySelected && !selectedIds.has(m.id)) return false;
          if (vendorFilter && m.vendor !== vendorFilter) return false;
          if (q && !m.id.toLowerCase().includes(q) && !(m.vendor || "").toLowerCase().includes(q)) return false;
          return true;
        });
      }, [models, selectedIds, search, vendorFilter, onlySelected]);

      const stats = useMemo(() => {
        let img = 0;
        let reason = 0;
        for (const m of models) {
          if (!selectedIds.has(m.id)) continue;
          if (m.imageEnabled) img++;
          if (m.reasoningEnabled) reason++;
        }
        return { total: models.length, selected: selectedIds.size, img, reason };
      }, [models, selectedIds]);

      const updateModel = useCallback((id, patch) => {
        setModels((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
      }, []);

      const handlePresetChange = (val) => {
        setReasoningPreset(val);
        const tpl = makeReasoningTemplate(val);
        setModels((prev) =>
          prev.map((m) => (m.reasoningEnabled ? { ...m, reasoningEfforts: { ...tpl } } : m))
        );
      };

      const buildPayloadModels = useCallback(() => {
        return models.filter((m) => selectedIds.has(m.id)).map(buildModelProfile);
      }, [models, selectedIds]);

      const handlePreview = async () => {
        setAlert(null);
        try {
          const payloadModels = buildPayloadModels();
          const res = await callHostApi("preview", {
            providerId: providerId.trim(),
            apiKeyEnv: apiKeyEnv.trim(),
            api: providerApi.trim(),
            baseURL: baseURL.trim(),
            isBuiltinCatalog,
            models: payloadModels
          });
          setPreviewYaml(res.providerPreview || "");
          setShowPreview((v) => !v);
        } catch (err) {
          setAlert({ type: "err", text: err?.message || String(err) });
        }
      };

      const handleApply = async () => {
        setAlert(null);
        const pId = providerId.trim();
        const cleanUrl = baseURL.trim().replace(/\/+$/, "");
        if (!pId || !/^[a-zA-Z0-9_-]+$/.test(pId)) {
          setAlert({ type: "err", text: "供应商 ID 仅允许字母、数字、下划线和连字符" });
          return;
        }
        if (!cleanUrl && !isBuiltinCatalog) {
          setAlert({ type: "err", text: "请先填写有效的 Base URL" });
          return;
        }

        const envName = (apiKeyEnv.trim() || `${pId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_API_KEY`);
        const resolvedApi = providerApi.trim() || (isBuiltinCatalog ? "" : "openai-completions");
        const payloadModels = buildPayloadModels();
        if (payloadModels.length === 0) {
          setAlert({ type: "err", text: "请至少勾选一个模型" });
          return;
        }

        setApplying(true);
        try {
          // 1. Always create a timestamped backup on Host first
          let backupInfo = null;
          try {
            backupInfo = await callHostApi("backup", { includeCreds: Boolean(apiKey.trim()) });
          } catch {}

          // 2. Prefer DSH native Remote API for instant live reload inside Settings -> Models!
          const remoteSettings = ctx?.remote?.settings;
          const remoteCreds = ctx?.remote?.credentials;

          if (remoteSettings && typeof remoteSettings.mutate === "function") {
            const profile = { apiKeyEnv: envName };
            if (resolvedApi) profile.api = resolvedApi;
            if (cleanUrl) profile.baseURL = cleanUrl;
            profile.models = payloadModels;

            const writeRes = await remoteSettings.mutate(
              "llm-pi-ai",
              [{ op: "set", path: ["providers", pId], value: profile }],
              undefined
            );
            if (!writeRes?.ok) {
              throw new Error(writeRes?.error?.message || "写入 llm-pi-ai 配置失败");
            }
            if (apiKey.trim() && remoteCreds && typeof remoteCreds.set === "function") {
              const credRes = await remoteCreds.set(envName, apiKey.trim());
              if (!credRes?.ok) {
                throw new Error(`模型配置已写入，但密钥保存失败: ${credRes?.error?.message || "未知错误"}`);
              }
            }
            setAlert({
              type: "ok",
              text:
                `写入成功并已实时生效！供应商「${pId}」共更新 ${payloadModels.length} 个最强能力模型` +
                (backupInfo?.patchBackup ? `（原配置已备份至 ${backupInfo.patchBackup}）` : "") +
                `。无需重启，关闭弹窗即可看到最新配置。`
            });
          } else {
            // Fallback to Host file apply
            const res = await callHostApi("apply", {
              providerId: pId,
              apiKeyEnv: envName,
              api: resolvedApi,
              baseURL: cleanUrl,
              apiKey: apiKey.trim(),
              isBuiltinCatalog,
              models: payloadModels
            });
            setAlert({
              type: "ok",
              text: `写入成功！已更新供应商「${res.providerId}」共 ${res.modelCount} 个模型（原配置已备份至 ${res.patchBackup}）。`
            });
          }
        } catch (err) {
          setAlert({ type: "err", text: err?.message || String(err) });
        } finally {
          setApplying(false);
        }
      };

      const footer = h(
        "div",
        { className: "dsh-mac-between", style: { width: "100%" } },
        h(
          "span",
          { className: "dsh-mac-label" },
          stats.selected > 0
            ? `已勾选 ${stats.selected} 个模型（图片输入 ${stats.img} / 推理等级 ${stats.reason}）`
            : "请先获取并勾选要写入的模型"
        ),
        h(
          "div",
          { className: "dsh-mac-row" },
          h(Button, { variant: "ghost", size: "sm", onClick: onClose }, "关闭"),
          h(
            Button,
            { variant: "outline", size: "sm", disabled: stats.selected === 0, onClick: handlePreview },
            showPreview ? "收起 YAML" : "预览 YAML"
          ),
          h(
            Button,
            { variant: "primary", size: "sm", disabled: stats.selected === 0 || applying, onClick: handleApply },
            applying ? "正在备份并写入..." : "一键写入并热生效"
          )
        )
      );

      return h(
        Modal,
        {
          open,
          onClose,
          title: "最强模型获取设置",
          closeLabel: "关闭",
          description: "自动对接阿里云百炼 / OpenAI 兼容接口元数据，将每个模型配置为最强上下文、最大输出、图片多模态与推理等级，写入前自动备份。",
          className: "dsh-mac-modal",
          footer
        },
        h(
          "div",
          { className: "dsh-mac-modal-body" },
          alert &&
            h(
              "div",
              { className: `dsh-mac-alert ${alert.type === "err" ? "dsh-mac-alert-err" : "dsh-mac-alert-ok"}` },
              alert.text
            ),
          h(
            "div",
            { className: "dsh-mac-grid" },
            h(
              "div",
              { className: "dsh-mac-field" },
              h("label", { className: "dsh-mac-label" }, "选择供应商（或新增）"),
              h(
                "select",
                {
                  className: "dsh-mac-select",
                  value: selectedProviderKey,
                  onChange: (e) => applyProviderSelection(configData?.providers || [], catalogProviders, e.target.value)
                },
                h(
                  "optgroup",
                  { label: "当前已配置供应商" },
                  ...(configData?.providers || []).map((p) => {
                    const cat = catalogProviders.find((c) => c.provider === p.id && !c.declared);
                    return h(
                      "option",
                      { key: p.id, value: p.id },
                      `${p.id}（${cat ? "内置目录 · " : ""}已有 ${p.models.length} 个模型）`
                    );
                  })
                ),
                catalogProviders.some((c) => !c.declared && !(configData?.providers || []).some((p) => p.id === c.provider)) &&
                  h(
                    "optgroup",
                    { label: "DSH 内置第三方提供商（免填 URL）" },
                    ...catalogProviders
                      .filter((c) => !c.declared && !(configData?.providers || []).some((p) => p.id === c.provider))
                      .map((c) => h("option", { key: c.provider, value: c.provider }, `${c.provider}${c.displayName && c.displayName !== c.provider ? ` (${c.displayName})` : ""}`))
                  ),
                h("option", { value: "__new__" }, "+ 新增自定义供应商")
              )
            ),
            h(
              "div",
              { className: "dsh-mac-field" },
              h("label", { className: "dsh-mac-label" }, "供应商 ID"),
              h("input", {
                className: "dsh-mac-input",
                value: providerId,
                placeholder: "例如: aliyun",
                onChange: (e) => {
                  const v = e.target.value;
                  setProviderId(v);
                  if (selectedProviderKey === "__new__") {
                    const clean = v.trim().toUpperCase().replace(/[^A-Z0-9]/g, "_");
                    setApiKeyEnv(clean ? `${clean}_API_KEY` : "");
                  }
                }
              })
            ),
            h(
              "div",
              { className: "dsh-mac-field" },
              h("label", { className: "dsh-mac-label" }, "API Key 环境变量名"),
              h("input", {
                className: "dsh-mac-input",
                value: apiKeyEnv,
                placeholder: "例如: ALIYUN_API_KEY",
                onChange: (e) => setApiKeyEnv(e.target.value)
              })
            ),
            h(
              "div",
              { className: "dsh-mac-field" },
              h("label", { className: "dsh-mac-label" }, "推理等级档位模板"),
              h(
                "select",
                {
                  className: "dsh-mac-select",
                  value: reasoningPreset,
                  onChange: (e) => handlePresetChange(e.target.value)
                },
                h("option", { value: "3" }, "标准三档 (low / medium / high)"),
                h("option", { value: "4" }, "四档含极高 (low / medium / high / xhigh)")
              )
            ),
            h(
              "div",
              { className: "dsh-mac-field dsh-mac-field-wide" },
              h(
                "label",
                { className: "dsh-mac-label" },
                isBuiltinCatalog
                  ? "Base URL（可选：已识别为 DSH 内置提供商，留空即使用官方内置地址与模型目录）"
                  : "Base URL（阿里云百炼自动调用 /api/v1/models 获取精确规格）"
              ),
              h("input", {
                className: "dsh-mac-input",
                value: baseURL,
                placeholder: isBuiltinCatalog
                  ? `留空默认使用内置地址${defaultBaseURL ? ` (${defaultBaseURL})` : ""}`
                  : "https://<workspace>.cn-beijing.maas.aliyuncs.com/compatible-mode/v1",
                onChange: (e) => setBaseURL(e.target.value)
              })
            ),
            h(
              "div",
              { className: "dsh-mac-field dsh-mac-field-wide" },
              h("label", { className: "dsh-mac-label" }, `API Key${keyHint ? `（${keyHint}）` : ""}`),
              h("input", {
                type: "password",
                className: "dsh-mac-input",
                value: apiKey,
                placeholder: "留空则自动复用已保存密钥；新增或更换密钥请粘贴",
                onChange: (e) => setApiKey(e.target.value)
              })
            )
          ),
          h(
            "div",
            { className: "dsh-mac-row" },
            h(
              Button,
              { variant: "primary", size: "sm", disabled: fetching, onClick: () => doFetchModels() },
              fetching ? "正在拉取官方模型元数据..." : "一键获取模型并智能匹配最强配置"
            ),
            sourceLabel && h("span", { className: "dsh-mac-label" }, sourceLabel)
          ),
          models.length > 0 &&
            h(
              React.Fragment,
              null,
              h(
                "div",
                { className: "dsh-mac-between" },
                h(
                  "div",
                  { className: "dsh-mac-row" },
                  h("input", {
                    className: "dsh-mac-input",
                    style: { width: "190px" },
                    placeholder: "搜索模型 ID / 厂商...",
                    value: search,
                    onChange: (e) => setSearch(e.target.value)
                  }),
                  h(
                    "select",
                    {
                      className: "dsh-mac-select",
                      style: { width: "135px" },
                      value: vendorFilter,
                      onChange: (e) => setVendorFilter(e.target.value)
                    },
                    h("option", { value: "" }, `全部厂商 (${vendors.length})`),
                    ...vendors.map((v) => h("option", { key: v, value: v }, v))
                  ),
                  h(
                    "label",
                    { className: "dsh-mac-check" },
                    h("input", {
                      type: "checkbox",
                      checked: onlySelected,
                      onChange: (e) => setOnlySelected(e.target.checked)
                    }),
                    "仅看已勾选"
                  )
                ),
                h(
                  "div",
                  { className: "dsh-mac-row" },
                  h(
                    Button,
                    {
                      variant: "outline",
                      size: "sm",
                      onClick: () => setSelectedIds(new Set(models.filter((m) => m.alreadyConfigured).map((m) => m.id)))
                    },
                    "仅选已配置"
                  ),
                  h(
                    Button,
                    {
                      variant: "outline",
                      size: "sm",
                      onClick: () => setSelectedIds(new Set(models.filter((m) => m.isChatModel).map((m) => m.id)))
                    },
                    "全选对话模型"
                  ),
                  h(
                    Button,
                    {
                      variant: "outline",
                      size: "sm",
                      onClick: () =>
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          for (const m of models) {
                            if (m.supportsImage && m.isChatModel) next.add(m.id);
                          }
                          return next;
                        })
                    },
                    "加选多模态"
                  ),
                  h(
                    Button,
                    { variant: "ghost", size: "sm", onClick: () => setSelectedIds(new Set()) },
                    "清空"
                  )
                )
              ),
              h(
                "div",
                { className: "dsh-mac-table-wrap" },
                h(
                  "table",
                  { className: "dsh-mac-table" },
                  h(
                    "thead",
                    null,
                    h(
                      "tr",
                      null,
                      h(
                        "th",
                        { style: { width: "32px" } },
                        h("input", {
                          type: "checkbox",
                          checked: filteredModels.length > 0 && filteredModels.every((m) => selectedIds.has(m.id)),
                          onChange: (e) => {
                            const checked = e.target.checked;
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              for (const m of filteredModels) {
                                if (checked) next.add(m.id);
                                else next.delete(m.id);
                              }
                              return next;
                            });
                          }
                        })
                      ),
                      h("th", null, "模型 ID / 能力标签"),
                      h("th", null, "上下文窗口"),
                      h("th", null, "最大输出 Token"),
                      h("th", null, "输入类型"),
                      h("th", null, "推理等级")
                    )
                  ),
                  h(
                    "tbody",
                    null,
                    ...filteredModels.map((m) => {
                      const isSel = selectedIds.has(m.id);
                      return h(
                        "tr",
                        { key: m.id, className: isSel ? "is-selected" : "" },
                        h(
                          "td",
                          null,
                          h("input", {
                            type: "checkbox",
                            checked: isSel,
                            onChange: (e) => {
                              const checked = e.target.checked;
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (checked) next.add(m.id);
                                else next.delete(m.id);
                                return next;
                              });
                            }
                          })
                        ),
                        h(
                          "td",
                          null,
                          h("div", { className: "dsh-mac-model-id" }, m.id),
                          h(
                            "div",
                            { className: "dsh-mac-badges" },
                            m.alreadyConfigured && h("span", { className: "dsh-mac-badge dsh-mac-badge-exist" }, "已配置"),
                            m.supportsImage &&
                              h("span", { className: "dsh-mac-badge dsh-mac-badge-img" }, m.supportsVideo ? "图+视多模态" : "视觉多模态"),
                            m.supportsReasoning && h("span", { className: "dsh-mac-badge dsh-mac-badge-reason" }, "深度思考"),
                            m.metadataSource === "dsh-catalog" &&
                              h("span", { className: "dsh-mac-badge dsh-mac-badge-exist" }, "DSH官方目录"),
                            m.metadataSource === "heuristic" &&
                              h("span", { className: "dsh-mac-badge dsh-mac-badge-heur" }, "智能推测"),
                            m.vendor && h("span", { className: "dsh-mac-badge dsh-mac-badge-muted" }, m.vendor)
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "div",
                            { className: "dsh-mac-row" },
                            h("input", {
                              type: "number",
                              className: "dsh-mac-input dsh-mac-num",
                              value: m.contextWindow || "",
                              placeholder: "默认",
                              onChange: (e) => updateModel(m.id, { contextWindow: e.target.value ? Number(e.target.value) : null })
                            }),
                            h("span", { className: "dsh-mac-human" }, fmtTokens(m.contextWindow))
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "div",
                            { className: "dsh-mac-row" },
                            h("input", {
                              type: "number",
                              className: "dsh-mac-input dsh-mac-num",
                              value: m.maxTokens || "",
                              placeholder: "默认",
                              onChange: (e) => updateModel(m.id, { maxTokens: e.target.value ? Number(e.target.value) : null })
                            }),
                            h("span", { className: "dsh-mac-human" }, fmtTokens(m.maxTokens))
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "div",
                            { className: "dsh-mac-row" },
                            h(
                              "label",
                              { className: "dsh-mac-check" },
                              h("input", { type: "checkbox", checked: true, disabled: true }),
                              "文本"
                            ),
                            h(
                              "label",
                              { className: "dsh-mac-check" },
                              h("input", {
                                type: "checkbox",
                                checked: Boolean(m.imageEnabled),
                                onChange: (e) => updateModel(m.id, { imageEnabled: e.target.checked })
                              }),
                              "图片"
                            )
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "label",
                            { className: "dsh-mac-check" },
                            h("input", {
                              type: "checkbox",
                              checked: Boolean(m.reasoningEnabled),
                              onChange: (e) =>
                                updateModel(m.id, {
                                  reasoningEnabled: e.target.checked,
                                  reasoningEfforts: e.target.checked ? makeReasoningTemplate(reasoningPreset) : null
                                })
                            }),
                            m.reasoningEnabled ? Object.keys(m.reasoningEfforts || {}).join("/") : "关闭"
                          )
                        )
                      );
                    })
                  )
                )
              )
            ),
          showPreview &&
            previewYaml &&
            h("pre", { className: "dsh-mac-preview" }, previewYaml)
        )
      );
    }

    function ModelsAutoConfigFooter({ ctx }) {
      const [open, setOpen] = useState(false);
      useEffect(() => { ensureStyles(); }, []);

      return h(
        React.Fragment,
        null,
        h(
          "div",
          { className: "dsh-mac-footer-card" },
          h(
            "div",
            { className: "dsh-mac-footer-info" },
            h("div", { className: "dsh-mac-footer-title" }, "最强模型获取设置"),
            h(
              "div",
              { className: "dsh-mac-footer-desc" },
              "一键拉取阿里云百炼 / OpenAI 兼容接口模型元数据，自动填满最大上下文、最大输出 Token、图片多模态输入与推理等级，并实时热生效。"
            )
          ),
          h(
            Button,
            { variant: "primary", size: "sm", className: "dsh-mac-nowrap-btn", onClick: () => setOpen(true) },
            "最强模型获取设置"
          )
        ),
        h(AutoConfigModal, {
          open,
          onClose: () => setOpen(false),
          ctx,
          initialProviderId: null,
          autoFetchOnOpen: false
        })
      );
    }

    function ProviderCardQuickAction({ ctx, provider, configured }) {
      const [open, setOpen] = useState(false);
      useEffect(() => { ensureStyles(); }, []);

      const routeId = provider?.provider || provider?.id;
      if (!configured || !routeId) return null;

      return h(
        React.Fragment,
        null,
        h(
          "div",
          { className: "dsh-mac-card-bar" },
          h(
            "span",
            { className: "dsh-mac-card-bar-text" },
            `一键同步「${provider?.displayName || routeId}」最强上下文、输出、图片与推理配置`
          ),
          h(
            Button,
            { variant: "outline", size: "sm", className: "dsh-mac-nowrap-btn", onClick: () => setOpen(true) },
            "最强模型获取设置"
          )
        ),
        h(AutoConfigModal, {
          open,
          onClose: () => setOpen(false),
          ctx,
          initialProviderId: routeId,
          autoFetchOnOpen: true
        })
      );
    }

    const inject = ["slots", "remote", "remote.settings", "remote.credentials", "remote.llm"];

    function apply(ctx) {
      ensureStyles();

      // 1. Primary native entry in Settings -> Models footer
      ctx.slots.inject("settings.models.footer", () =>
        ctx.slots.register(
          {
            name: "settings.models.footer",
            id: "dsh-model-auto-config-footer",
            order: 10,
            inject: () => ({ ctx })
          },
          ModelsAutoConfigFooter
        )
      );

      // 2. Quick inline entry inside custom / pi-ai provider cards (safe guarded)
      ctx.slots.inject("settings.models.provider-card", () => {
        try {
          return ctx.slots.register(
            {
              name: "settings.models.provider-card",
              key: "llm-pi-ai",
              inject: () => ({ ctx })
            },
            ProviderCardQuickAction
          );
        } catch {
          return () => {};
        }
      });
    }

    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  }
});
