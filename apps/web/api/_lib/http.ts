import { NOME_COOKIE } from "./seguranca.js";
import type { RequisicaoApi, RespostaApi } from "./tipos.js";

const LIMITE_CORPO = 128 * 1024;

export function json(res: RespostaApi, status: number, corpo: unknown, extra?: Record<string, string>): void {
  const texto = JSON.stringify(corpo);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [nome, valor] of Object.entries(extra ?? {})) res.setHeader(nome, valor);
  res.end(texto);
}

export function texto(
  res: RespostaApi,
  status: number,
  corpo: string,
  tipo: string,
  extra?: Record<string, string>,
): void {
  res.statusCode = status;
  res.setHeader("Content-Type", tipo);
  res.setHeader("Cache-Control", "no-store");
  for (const [nome, valor] of Object.entries(extra ?? {})) res.setHeader(nome, valor);
  res.end(corpo);
}

interface CorpoComStream extends RequisicaoApi {
  on?(evento: string, ouvinte: (...args: unknown[]) => void): unknown;
  destroy?(): void;
}

export async function lerCorpoJson(req: RequisicaoApi): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }
  const fluxo = req as CorpoComStream;
  if (typeof fluxo.on !== "function") return null;
  return new Promise((resolver, rejeitar) => {
    const partes: Buffer[] = [];
    let tamanho = 0;
    fluxo.on?.("data", (parte: unknown) => {
      const buffer = Buffer.isBuffer(parte) ? parte : Buffer.from(String(parte));
      tamanho += buffer.length;
      if (tamanho > LIMITE_CORPO) {
        fluxo.destroy?.();
        resolver(null);
        return;
      }
      partes.push(buffer);
    });
    fluxo.on?.("end", () => {
      if (tamanho === 0) return resolver(null);
      try {
        resolver(JSON.parse(Buffer.concat(partes).toString("utf8")));
      } catch {
        resolver(null);
      }
    });
    fluxo.on?.("error", () => rejeitar(new Error("Falha ao ler o corpo")));
  });
}

export function caminhoDaRequisicao(req: RequisicaoApi): URL {
  return new URL(req.url ?? "/", "http://localhost");
}

export function cabecalho(req: RequisicaoApi, nome: string): string {
  const valor = req.headers[nome.toLowerCase()];
  return Array.isArray(valor) ? (valor[0] ?? "") : (valor ?? "");
}

export function ipDaRequisicao(req: RequisicaoApi): string {
  return (
    cabecalho(req, "x-forwarded-for").split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    "desconhecido"
  );
}

export function origemConfere(req: RequisicaoApi): boolean {
  const origem = cabecalho(req, "origin");
  if (!origem) return true;
  try {
    return new URL(origem).host === cabecalho(req, "host");
  } catch {
    return false;
  }
}

export function lerCookie(req: RequisicaoApi, nome = NOME_COOKIE): string | undefined {
  const bruto = cabecalho(req, "cookie");
  for (const parte of bruto.split(";")) {
    const [chave, ...resto] = parte.trim().split("=");
    if (chave === nome) return decodeURIComponent(resto.join("="));
  }
  return undefined;
}

export function cookieSessao(valor: string, codigo: string, seguro: boolean): string {
  const partes = [
    `${NOME_COOKIE}=${encodeURIComponent(valor)}`,
    `Path=/api/turmas/${codigo}`,
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=7200",
  ];
  if (seguro) partes.push("Secure");
  return partes.join("; ");
}

export function cookieExpirado(codigo: string, seguro: boolean): string {
  const partes = [
    `${NOME_COOKIE}=`,
    `Path=/api/turmas/${codigo}`,
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
  ];
  if (seguro) partes.push("Secure");
  return partes.join("; ");
}

export function requisicaoSegura(req: RequisicaoApi): boolean {
  return cabecalho(req, "x-forwarded-proto") === "https" || process.env.VERCEL === "1";
}
