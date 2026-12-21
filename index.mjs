import { startServer, handleApiRequest, DEFAULT_PORT } from "./server.mjs";

/**
 * DeepSeek Harness 原生 Cordis 插件宿主入口
 * 1. 随 Harness 启动托管本地服务 (http://127.0.0.1:3847，开启 CORS 支持桌面端原生弹窗直接调用)
 * 2. 若运行在 Web 宿主下（存在 ctx.webServer），同时挂载同源路由 /api/model-auto-config/*，支持远程访问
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
      ctx?.logger?.info?.(`[model-auto-config] Host API & Web UI ready at ${h.url}`);
    })
    .catch((err) => {
      if (err?.code === "EADDRINUSE") {
        ctx?.logger?.info?.(`[model-auto-config] Port ${port} already active, reusing existing server`);
      } else {
        ctx?.logger?.warn?.(`[model-auto-config] Failed to start server: ${err?.message || err}`);
      }
    });

  // Optional same-origin route on DSH webServer (when running web carrier / remote access)
  if (typeof ctx?.inject === "function") {
    ctx.inject(["webServer"], (webCtx) => {
      if (typeof webCtx?.webServer?.register !== "function") return;
      webCtx.effect(() => {
        try {
          return webCtx.webServer.register({
            kind: "prefix",
            path: "/api/model-auto-config",
            auth: "authenticated",
            resource: async (request) => {
              try {
                const u = new URL(request.url, "http://dsh.local");
                const subPath = u.pathname.replace(/^\/api\/model-auto-config/, "/api");
                const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
                const handled = await handleApiRequest(subPath, request.method, body);
                if (!handled) {
                  return new Response(JSON.stringify({ error: "Not Found" }), {
                    status: 404,
                    headers: { "Content-Type": "application/json; charset=utf-8" }
                  });
                }
                return new Response(JSON.stringify(handled.data), {
                  status: handled.status,
                  headers: { "Content-Type": "application/json; charset=utf-8" }
                });
              } catch (err) {
                return new Response(JSON.stringify({ error: err?.message || String(err) }), {
                  status: 500,
                  headers: { "Content-Type": "application/json; charset=utf-8" }
                });
              }
            }
          });
        } catch (err) {
          webCtx?.logger?.warn?.(`[model-auto-config] webServer route skipped: ${err?.message || err}`);
          return () => {};
        }
      }, "model-auto-config: webServer route");
    });
  }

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
