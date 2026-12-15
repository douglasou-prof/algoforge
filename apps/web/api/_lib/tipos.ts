import type { Progresso } from "../../src/lib/progresso.js";

export interface RequisicaoApi {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string | null };
}

export interface RespostaApi {
  statusCode: number;
  setHeader(nome: string, valor: string | string[]): unknown;
  end(dados?: string): void;
}

export interface MetaTurma {
  versao: 1;
  codigo: string;
  pinHash: string;
  pinSalt: string;
  criadaEm: string;
}

export interface RegistroEstudante {
  versao: 1;
  turma: string;
  apelido: string;
  criadoEm: string;
  atualizadoEm: string;
  progresso: Progresso;
  /** Última versão de progresso aceita; versões iguais ou menores são ignoradas (reenvio fora de ordem). */
  versaoProgresso?: number;
}

export interface ResultadoProgresso {
  atualizadoEm: string;
  versao: number;
  /** True quando o servidor já tinha esta versão e não gravou nada de novo. */
  ignorado: boolean;
}

export interface TurmaCriada {
  codigo: string;
  pin: string;
  criadaEm: string;
}

export interface EstudanteConectado {
  token: string;
  apelido: string;
  turma: string;
  atualizadoEm: string;
}
