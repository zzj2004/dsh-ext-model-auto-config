import { startServer, DEFAULT_PORT } from "./server.mjs";

/**
 * DeepSeek Harness 原生 Cordis 插件入口
 * 随 Harness 桌面端启动自动托管本地可视化配置面板 (127.0.0.1:3847)，并在退出时优雅关闭。
 */
export const name = "dsh-model-auto-config";

export function apply(ctx, config = {}) {
  const port = Number(config?.port || DEFAULT_PORT);
  let handle = null;
  let disposed = false;

  const startPromise = startServer({ port, open: false, quiet: true })
    .then((h) => {
      if (disposed) return h.close();
      handle = h;
      ctx?.logger?.info?.(`[model-auto-config] Web UI ready at ${h.url}`);
    })
    .catch((err) => {
      if (err?.code === "EADDRINUSE") {
        ctx?.logger?.info?.(`[model-auto-config] Port ${port} already active, reusing existing UI server`);
      } else {
        ctx?.logger?.warn?.(`[model-auto-config] Failed to start Web UI: ${err?.message || err}`);
      }
    });

  const dispose = async () => {
    disposed = true;
    await startPromise.catch(() => {});
    if (handle) {
      await handle.close();
      handle = null;
    }
  };

  if (typeof ctx?.effect === "function") {
    ctx.effect(() => () => {
      void dispose();
    });
  } else if (typeof ctx?.on === "function") {
    ctx.on("dispose", () => {
      void dispose();
    });
  }
}
