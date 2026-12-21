# `@dsh-ext/model-auto-config`

**DeepSeek Harness 原生 Cordis 插件 & 一键模型最强配置工具**

在 DeepSeek Harness 中添加第三方模型供应商（尤其是阿里云百炼）时，点击「获取模型清单」拉取到的所有模型默认参数都是统一的（默认上下文 `1M`、最大输出 `128K`、**未勾选图片多模态输入**、**未开启推理等级**），逐个手动修改非常繁琐。

本插件通过自动对接**阿里云百炼原生元数据接口**（`/api/v1/models`）与 **OpenAI 兼容接口**（`/models`），自动识别每个模型的**最强能力**并一键安全写入 DeepSeek Harness 配置文件：

- **上下文窗口 (`contextWindow`)**：自动填入官方最大上下文（如 `262144`、`1000000`、`1048576`）
- **最大输出 Token (`maxTokens`)**：自动取标准/思考模式中的最大输出上限（如 `65536`、`131072`、`262144`、`393216`、`1048576`）
- **多模态图片输入 (`input`)**：自动识别支持图像/视频理解的模型，写入 `input: [text, image]`；纯文本模型准确保留 `input: [text]`
- **推理等级 (`reasoningEfforts`)**：自动识别支持深度思考 (`Reasoning`) 的模型，一键开启 `low / medium / high`（也支持切换为含 `xhigh` 的四档模板）
- **安全写入与自动备份**：基于 AST 修改 `~/.dsh/profiles/desktop/cordis.patch.yml`（以及 `~/.dsh/.credentials.yaml`），保留原有注释与其他插件配置，每次写入前自动在 `backups/` 目录生成带时间戳的备份

---

## v2.0 亮点：原生嵌入 DeepSeek Harness「设置 → 模型」界面

安装插件后，**无需打开外部浏览器、无需重启应用**，直接在 DeepSeek Harness 原生界面中即可完成全部操作：

1. **原生「最强模型获取设置」入口**：
   - 在 **设置 → 模型** 页尾（`settings.models.footer` 插槽）新增原生操作栏与 **「最强模型获取设置」** 按钮；
   - 同时在每个自定义 / `llm-pi-ai` 供应商卡片内（`settings.models.provider-card` 插槽）提供快捷入口，点开自动选中该供应商并拉取最新官方元数据。
2. **原生模态框（`<Modal>`）**：直接复用 `@deepseek-ai/dsh-client-ui-primitives/client`，自动适配 DeepSeek Harness 浅色 / 深色主题与快捷键关闭。
3. **热生效无需重启**：写入前先自动在 `backups/` 备份，再通过 DSH 原生 `ctx.remote.settings.mutate` 与 `ctx.remote.credentials.set` 持久化，**保存后设置页立刻刷新生效**。
4. **多通道全覆盖**：同时内置 MCP 对话工具、独立本地 Web 界面（`http://127.0.0.1:3847`）和命令行 CLI。

---

## 三种使用方式（按需任选）

### 方式一：安装为 DeepSeek Harness 原生 Cordis 插件（推荐）

插件随 DeepSeek Harness 启动自动挂载三项能力：
1. **原生设置页 UI（`lib/client.js`）**：打开 **设置 → 模型**，点击 **「最强模型获取设置」** 按钮即弹出原生窗口。
2. **内置 MCP 对话工具**：直接在 DeepSeek Harness 聊天框用自然语言让 Agent 帮你同步或新增供应商（注册工具：`model_config_list_providers`、`model_config_sync`、`model_config_open_ui`）。
3. **后台本地服务与同源路由**：桌面端托管在 `http://127.0.0.1:3847`（支持独立浏览器访问），Web 宿主模式下同步挂载 `/api/model-auto-config/*` 同源路由。

#### Windows 一键安装
1. 先完全退出正在运行的 DeepSeek Harness 桌面端。
2. 克隆本仓库并执行安装脚本：

```powershell
git clone https://github.com/zzj2004/dsh-ext-model-auto-config.git
cd dsh-ext-model-auto-config
powershell -ExecutionPolicy Bypass -File .\install-to-dsh.ps1
```

3. 重新启动 DeepSeek Harness 桌面端即可生效。

> 卸载插件：运行 `powershell -ExecutionPolicy Bypass -File .\uninstall-from-dsh.ps1` 后重启 DeepSeek Harness。

#### 生效后在 DeepSeek Harness 中直接对话使用
- *「帮我查看当前配置的第三方模型供应商」*
- *「把 aliyun 里的模型自动更新成最强配置，先预览一下再写入」*
- *「新增一个百炼供应商 `bailian`，Base URL 是 `https://<workspace>.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`，API Key 是 `sk-...`，自动勾选多模态和推理能力」*
- *「打开模型一键配置可视化页面」*

---

### 方式二：独立可视化 Web 界面（免安装插件也可用）

Windows 用户直接双击 [`启动配置工具.bat`](./启动配置工具.bat)，或在终端运行：

```bash
npm install
npm start
```

浏览器将自动打开 `http://127.0.0.1:3847`：
1. 选择已有供应商（留空 API Key 即自动复用 `~/.dsh/.credentials.yaml` 中已保存的密钥）或选择「新增自定义供应商」并填写 Base URL 与 API Key。
2. 点击 **「一键获取模型并智能匹配最强配置」**。
3. 在表格中按厂商/关键字筛选、勾选或微调参数，点击 **「预览 YAML」** 确认无误后点击 **「一键写入 DeepSeek Harness 配置」**。

---

### 方式三：命令行 CLI 一键同步

```bash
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
   - 调用 `<baseURL>/models`，自动兼容解析 `context_length`、`max_output_tokens`、`architecture.input_modalities`、`supported_parameters` 等扩展元数据字段，并提供可视化表格手动微调。

## 隐私与安全说明

- 本地服务仅监听 `127.0.0.1`（本机回环地址），不对外暴露。
- 配置文件读取接口仅返回脱敏后的密钥掩码（如 `sk-xx****xxxx`），不会在前端或 MCP 返回中输出明文 API Key。
- 所有写操作均会先在插件目录的 `backups/` 下备份原 `cordis.patch.yml` 与 `.credentials.yaml`（该目录已在 `.gitignore` 中排除）。

## 环境要求

- Node.js >= 22.0.0
- DeepSeek Harness >= 0.3.0-rc.1（独立 Web UI / CLI 模式不限版本，只需存在 `~/.dsh/profiles/desktop/cordis.patch.yml`）

## License

[MIT](./LICENSE)
