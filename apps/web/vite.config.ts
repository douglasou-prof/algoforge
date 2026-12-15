import type { IncomingMessage, ServerResponse } from "node:http";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { atender } from "./api/_lib/adaptador";

/** Serve as funções de `api/` no `vite dev` e no `vite preview`, sem precisar da CLI da Vercel. */
function apiLocal(): Plugin {
  function middleware(req: IncomingMessage, res: ServerResponse, proximo: () => void) {
    if (!req.url?.startsWith("/api/")) return proximo();
    atender(req as never, res as never).catch((erro) => {
      console.error("Falha na API local", erro);
      if (!res.headersSent) res.statusCode = 500;
      res.end(JSON.stringify({ erro: "Erro interno na API local." }));
    });
  }

  return {
    name: "algoforge-api-local",
    configureServer(servidor) {
      servidor.middlewares.use(middleware);
    },
    configurePreviewServer(servidor) {
      servidor.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), apiLocal()],
  server: {
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  build: {
    target: "es2022",
  },
});
