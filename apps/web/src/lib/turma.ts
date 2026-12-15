import type { Progresso, ResumoTurma } from "./progresso";

export const CHAVE_TURMA = "algoforge:turma:v1";
export const CHAVE_PROFESSOR = "algoforge:professor:v1";

export interface PendenteSync {
  /** Número de sequência do progresso; o servidor ignora versões que já recebeu. */
  versao: number;
  progresso: Progresso;
  criadoEm: string;
}

export interface TurmaEstudante {
  codigo: string;
  apelido: string;
  token: string;
  ultimaSync: string | null;
  /** Última versão gerada neste navegador (0 = nenhuma). */
  versao: number;
  /** Progresso ainda não confirmado pelo servidor; sobrevive ao recarregamento. */
  pendente: PendenteSync | null;
}

export interface PainelOnline extends ResumoTurma {
  turma: string;
  geradoEm: string;
}

export class ErroTurma extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
  }
}

function armazenamentoPadrao(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function sessaoPadrao(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function normalizarCodigo(valor: string): string {
  return valor
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

export function carregarTurma(armazenamento = armazenamentoPadrao()): TurmaEstudante | null {
  if (!armazenamento) return null;
  try {
    const bruto = armazenamento.getItem(CHAVE_TURMA);
    if (!bruto) return null;
    const dado = JSON.parse(bruto) as Partial<TurmaEstudante>;
    if (
      typeof dado.codigo !== "string" ||
      typeof dado.apelido !== "string" ||
      typeof dado.token !== "string" ||
      dado.codigo.length !== 6 ||
      dado.token.length < 20
    ) {
      return null;
    }
    const versao =
      typeof dado.versao === "number" && Number.isInteger(dado.versao) && dado.versao >= 0 ? dado.versao : 0;
    return {
      codigo: dado.codigo,
      apelido: dado.apelido,
      token: dado.token,
      ultimaSync: typeof dado.ultimaSync === "string" ? dado.ultimaSync : null,
      versao,
      pendente: lerPendente(dado.pendente),
    };
  } catch {
    return null;
  }
}

function lerPendente(bruto: unknown): PendenteSync | null {
  if (!bruto || typeof bruto !== "object") return null;
  const dado = bruto as Partial<PendenteSync>;
  if (
    typeof dado.versao !== "number" ||
    !Number.isInteger(dado.versao) ||
    dado.versao < 1 ||
    typeof dado.criadoEm !== "string" ||
    !dado.progresso ||
    typeof dado.progresso !== "object"
  ) {
    return null;
  }
  return { versao: dado.versao, progresso: dado.progresso, criadoEm: dado.criadoEm };
}

export function salvarTurma(turma: TurmaEstudante, armazenamento = armazenamentoPadrao()): void {
  try {
    armazenamento?.setItem(CHAVE_TURMA, JSON.stringify(turma));
  } catch {
    // Sem armazenamento a turma dura só esta sessão.
  }
}

export function limparTurma(armazenamento = armazenamentoPadrao()): void {
  try {
    armazenamento?.removeItem(CHAVE_TURMA);
  } catch {
    // Nada a limpar.
  }
}

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      credentials: "same-origin",
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ErroTurma("Sem conexão com o servidor da turma.", 0);
  }
  const texto = await resposta.text();
  let corpo: unknown = null;
  try {
    corpo = texto ? JSON.parse(texto) : null;
  } catch {
    corpo = null;
  }
  if (!resposta.ok) {
    const mensagem =
      corpo && typeof corpo === "object" && typeof (corpo as { erro?: unknown }).erro === "string"
        ? (corpo as { erro: string }).erro
        : `O servidor respondeu ${resposta.status}.`;
    throw new ErroTurma(mensagem, resposta.status);
  }
  return corpo as T;
}

export async function consultarModoTurma(): Promise<"online" | "indisponivel" | "offline"> {
  try {
    const dados = await pedir<{ modo?: string }>("/api/status");
    return dados.modo === "online" ? "online" : "indisponivel";
  } catch (falha) {
    // Sem resposta do servidor (ou servidor fora do ar) é diferente de modo não configurado.
    return (falha as { status?: number }).status === 0 ? "offline" : "indisponivel";
  }
}

export function entrarNaTurma(codigo: string, apelido: string): Promise<{
  token: string;
  apelido: string;
  turma: string;
  atualizadoEm: string;
}> {
  return pedir(`/api/turmas/${encodeURIComponent(codigo)}/entrar`, {
    method: "POST",
    body: JSON.stringify({ apelido }),
  });
}

export interface ResultadoEnvio {
  atualizadoEm: string;
  /** True quando o servidor já tinha esta versão e não gravou nada de novo. */
  ignorado?: boolean;
}

export function enviarProgresso(
  turma: TurmaEstudante,
  progresso: Progresso,
  versao: number,
): Promise<ResultadoEnvio> {
  return pedir("/api/progresso", {
    method: "PUT",
    headers: { Authorization: `Bearer ${turma.token}` },
    body: JSON.stringify({ turma: turma.codigo, progresso, versao }),
  });
}

export function criarTurmaOnline(): Promise<{ codigo: string; pin: string; criadaEm: string }> {
  return pedir("/api/turmas", { method: "POST", body: "{}" });
}

export function entrarProfessor(codigo: string, pin: string): Promise<{ codigo: string }> {
  return pedir(`/api/turmas/${encodeURIComponent(codigo)}/sessao`, {
    method: "POST",
    body: JSON.stringify({ pin }),
  });
}

export function sairProfessor(codigo: string): Promise<unknown> {
  return pedir(`/api/turmas/${encodeURIComponent(codigo)}/sessao`, { method: "DELETE" });
}

export function carregarPainelOnline(codigo: string): Promise<PainelOnline> {
  return pedir(`/api/turmas/${encodeURIComponent(codigo)}/painel`);
}

export function encerrarTurma(codigo: string): Promise<unknown> {
  return pedir(`/api/turmas/${encodeURIComponent(codigo)}`, { method: "DELETE" });
}

export async function baixarCsvTurma(codigo: string): Promise<string> {
  const resposta = await fetch(`/api/turmas/${encodeURIComponent(codigo)}/export`, {
    credentials: "same-origin",
  });
  if (!resposta.ok) {
    throw new ErroTurma(
      resposta.status === 401
        ? "Sessão do professor expirada. Entre de novo."
        : "Não foi possível baixar o CSV.",
      resposta.status,
    );
  }
  return resposta.text();
}

export function carregarCodigoProfessor(sessao = sessaoPadrao()): string {
  try {
    return sessao?.getItem(CHAVE_PROFESSOR) ?? "";
  } catch {
    return "";
  }
}

export function salvarCodigoProfessor(codigo: string, sessao = sessaoPadrao()): void {
  try {
    if (codigo) sessao?.setItem(CHAVE_PROFESSOR, codigo);
    else sessao?.removeItem(CHAVE_PROFESSOR);
  } catch {
    // Sem sessão o painel pede o código a cada recarregamento.
  }
}
