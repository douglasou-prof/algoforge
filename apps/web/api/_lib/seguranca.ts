import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/** Sem letras e dígitos que se confundem ao ditar em sala: I, O, 0 e 1. */
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const TAMANHO_CODIGO = 6;

export const VALIDADE_SESSAO_MS = 2 * 60 * 60 * 1000;
export const NOME_COOKIE = "algoforge_sessao";

export function gerarCodigoTurma(): string {
  let codigo = "";
  for (let i = 0; i < TAMANHO_CODIGO; i += 1) {
    codigo += ALFABETO[randomInt(0, ALFABETO.length)];
  }
  return codigo;
}

export function codigoValido(codigo: string): boolean {
  return new RegExp(`^[${ALFABETO}]{${TAMANHO_CODIGO}}$`).test(codigo);
}

export function normalizarCodigo(valor: string): string {
  return valor.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function gerarPin(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function pinValido(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export function hashPin(pin: string, sal = randomBytes(16).toString("hex")): { hash: string; sal: string } {
  return { hash: scryptSync(pin, sal, 32).toString("hex"), sal };
}

export function conferirPin(pin: string, hash: string, sal: string): boolean {
  try {
    const esperado = Buffer.from(hash, "hex");
    const calculado = scryptSync(pin, sal, esperado.length);
    return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
  } catch {
    return false;
  }
}

export function gerarTokenEstudante(): string {
  return randomBytes(32).toString("base64url");
}

/** O servidor guarda só o hash do token; o caminho do registro deriva dele. */
export function idDoToken(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 40);
}

function segredo(): string {
  const valor = process.env.ALGOFORGE_SECRET ?? process.env.BLOB_READ_WRITE_TOKEN;
  if (valor) return valor;
  if (process.env.NODE_ENV === "production") {
    throw new Error("ALGOFORGE_SECRET não configurado");
  }
  return "segredo-de-desenvolvimento";
}

function assinatura(payload: string): string {
  return createHmac("sha256", segredo()).update(payload).digest("base64url");
}

export function criarSessaoProfessor(codigo: string, agora = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ c: codigo, e: agora + VALIDADE_SESSAO_MS })).toString(
    "base64url",
  );
  return `${payload}.${assinatura(payload)}`;
}

export function lerSessaoProfessor(
  token: string | undefined,
  codigo: string,
  agora = Date.now(),
): boolean {
  if (!token) return false;
  const [payload, assinaturaRecebida] = token.split(".");
  if (!payload || !assinaturaRecebida) return false;
  const esperada = assinatura(payload);
  const a = Buffer.from(assinaturaRecebida);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const dados = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      c?: string;
      e?: number;
    };
    return dados.c === codigo && typeof dados.e === "number" && dados.e > agora;
  } catch {
    return false;
  }
}

interface Limite {
  contagem: number;
  expira: number;
}

const limites = new Map<string, Limite>();

/** Limite de taxa em memória, suficiente para conter abuso simples em cada instância. */
export function permitir(chave: string, maximo: number, janelaMs: number, agora = Date.now()): boolean {
  const atual = limites.get(chave);
  if (!atual || atual.expira <= agora) {
    limites.set(chave, { contagem: 1, expira: agora + janelaMs });
    return true;
  }
  if (atual.contagem >= maximo) return false;
  atual.contagem += 1;
  return true;
}

export function limparLimites(): void {
  limites.clear();
}
