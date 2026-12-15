/**
 * Função mínima, sem imports, usada para conferir se o runtime da Vercel está de pé.
 * Se /api/ping responde e /api/status não, o problema está nos módulos importados pela API.
 */
export default function handler(
  _req: { method?: string },
  res: { statusCode: number; setHeader(nome: string, valor: string): void; end(corpo?: string): void },
): void {
  res.statusCode = 200;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(
    JSON.stringify({
      ok: true,
      ambiente: process.env.VERCEL === "1" ? "vercel" : "local",
      blob: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      node: process.version,
    }),
  );
}
