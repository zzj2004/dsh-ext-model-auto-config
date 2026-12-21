# `@dsh-ext/model-auto-config`

**DeepSeek Harness 原生 Cordis 插件（零后台端口占用）**

在 DeepSeek Harness 中添加第三方模型供应商（尤其是阿里云百炼）时，点击「获取模型清单」拉取到的所有模型默认参数都是统一的（默认上下文 `1M`、最大输出 `128K`、**未勾选图片多模态输入**、**未开启推理等级**），逐个手动修改非常繁琐。

本插件完全融入 DeepSeek Harness 原生插件体系，**不监听任何本地端口**，通过 DSH 原生 IPC 桥接（`ctx.connection.fetch.register`）自动对接**阿里云百炼原生元数据接口**（`/api/v1/models`）与 **OpenAI 兼容接口**（`/models`），把每个模型自动配置为**最强能力**并实时热生效：

- **上下文窗口 (`contextWindow`)**：自动填入官方最大上下文（如 `262144`、`1000000`、`1048576`）
- **最大输出 Token (`maxTokens`)**：自动取标准/思考模式中的最大输出上限（如 `65536`、`131072`、`262144`、`393216`、`1048576`）
- **多模态图片输入 (`input`)**：自动识别支持图像/视频理解的模型，写入 `input: [text, image]`；纯文本模型准确保留 `input: [text]`
- **推理等级 (`reasoningEfforts`)**：自动识别支持深度思考 (`Reasoning`) 的模型，一键开启 `low / medium / high`（也支持切换为含 `xhigh` 的四档模板）
- **安全写入与自动备份**：写入前自动在 `backups/` 目录生成带时间戳的备份，再通过 DSH 原生 `ctx.remote.settings.mutate` 与 `ctx.remote.credentials.set` 持久化，**保存即热生效，无需重启应用**

---

## 核心特性

1. **零后台端口占用**：桌面端直接走 DeepSeek Harness 原生 IPC 桥接（`__DSH_TRANSPORT__.fetch` → `ctx.connection.fetch.register('/api/model-auto-config')`）；Web 宿主模式下复用原有同源通道与所有权鉴权，彻底告别额外端口与跨域问题。
2. **原生嵌入「设置 → 模型」双入口**：
   - 页尾总入口（`settings.models.footer`）：支持新增自定义供应商或切换任意已有供应商；
   - 供应商卡片快捷入口（`settings.models.provider-card`）：点开自动选中对应供应商并立即拉取官方最强参数。
3. **原生 `<Modal>` 窗口**：直接复用 `@deepseek-ai/dsh-client-ui-primitives/client`，自动适配 DeepSeek Harness 浅色 / 深色主题。
4. **内置 MCP 对话工具 + 命令行 CLI**：除了设置页可视化窗口，也支持直接在对话里让 Agent 帮你同步，或通过 CLI 一键执行。

---

## 安装与使用

### 方式一：安装为 DeepSeek Harness 原生插件（推荐）

1. 先完全退出正在运行的 DeepSeek Harness 桌面端。
2. 克隆本仓库并执行一键安装脚本：

```powershell
git clone https://github.com/zzj2004/dsh-ext-model-auto-config.git
cd dsh-ext-model-auto-config
powershell -ExecutionPolicy Bypass -File .\install-to-dsh.ps1
```

3. 重新启动 DeepSeek Harness 桌面端即可生效：
   - **原生界面使用**：打开 **「设置」→「模型」**，点击供应商卡片内或页尾的 **「最强模型获取设置」** 按钮，在原生弹窗中拉取、筛选/勾选、预览 YAML 并一键热生效写入。
   - **对话式使用（内置 MCP 工具）**：直接在聊天框里说：
     - *「帮我查看当前配置的第三方模型供应商」*
     - *「把 aliyun 里的模型自动更新成最强配置，先预览一下再写入」*
     - *「新增一个百炼供应商 `bailian`，Base URL 是 `https://<workspace>.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`，API Key 是 `sk-...`，自动勾选多模态和推理能力」*

> 卸载插件：运行 `powershell -ExecutionPolicy Bypass -File .\uninstall-from-dsh.ps1` 后重启 DeepSeek Harness。

---

### 方式二：命令行 CLI（免安装插件也可用，同样零端口）

```bash
npm install

# 1. 仅预览（dry-run，不修改任何文件）
node cli.mjs --provider aliyun --dry-run

# 2. 自动备份并写入当前 aliyun 已有模型的最强配置
node cli.mjs --provider aliyun --apply

# 3. 新增供应商并导入全部对话模型（可选 --levels 4 启用四档推理等级）
node cli.mjs --provider bailian \
  --url "https://<workspace>.cn-beijing.maas.aliyuncs.com/compatible-mode/v1" \
  --key "sk-your-api-key" \
  --all --levels 3 --apply
```

---

## 工作原理

1. **阿里云百炼（`*.maas.aliyuncs.com` / `*.dashscope.aliyuncs.com`）**：
   - 同时调用 `<origin>/api/v1/models`（分页获取官方完整元数据）和 `<baseURL>/models`（获取当前业务空间兼容模式实际可用模型）。
   - 解析 `model_info.context_window`、`max_output_tokens` / `reasoning_max_output_tokens`、`inference_metadata.request_modality`（含 `Image`/`Video` 时映射为 `text + image`）以及 `capabilities`（含 `Reasoning` 时自动开启 `reasoningEfforts`）。
2. **其他 OpenAI 兼容供应商**：
   - 调用 `<baseURL>/models`，自动兼容解析 `context_length`、`max_output_tokens`、`architecture.input_modalities`、`supported_parameters` 等扩展元数据字段，并对仅返回 ID 的网关提供常见模型族启发式识别（标注「智能推测」徽标）与表格微调。

## 隐私与安全说明

- **零端口监听**：不开启任何额外的本地 HTTP 服务器或开放端口，仅通过 DSH 内部认证通道通信（且仅放行 `owner` 权限）。
- 配置读取接口仅返回脱敏后的密钥掩码（如 `sk-xx****xxxx`），绝不向前端或 MCP 返回明文 API Key。
- 每次写入前自动在插件目录 `backups/` 下备份原 `cordis.patch.yml` 与 `.credentials.yaml`（该目录已在 `.gitignore` 中排除）。

## 环境要求

- Node.js >= 22.0.0
- DeepSeek Harness >= 0.3.0-rc.1（CLI 模式不限版本，只需存在 `~/.dsh/profiles/desktop/cordis.patch.yml`）

## License

[MIT](./LICENSE)
