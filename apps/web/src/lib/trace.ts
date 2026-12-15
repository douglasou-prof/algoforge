import type { RunResult, TraceError, TraceEvent, TraceStep, Value } from "./interpreter/types";

/** Último passo executado até o índice atual, ou undefined antes do primeiro comando. */
export function passoEm(events: TraceEvent[], indice: number): TraceStep | undefined {
  let encontrado: TraceStep | undefined;
  for (const evento of events) {
    if (evento.indice > indice) break;
    if (evento.tipo === "passo") encontrado = evento;
  }
  return encontrado;
}

export function saidaAte(events: TraceEvent[], indice: number): string[] {
  const linhas: string[] = [];
  for (const evento of events) {
    if (evento.indice > indice) break;
    if (evento.tipo === "saida") linhas.push(evento.valor);
  }
  return linhas;
}

export function erroAte(events: TraceEvent[], indice: number): TraceError | undefined {
  for (const evento of events) {
    if (evento.indice > indice) break;
    if (evento.tipo === "erro") return evento;
  }
  return undefined;
}

export function terminouAte(events: TraceEvent[], indice: number): boolean {
  return events.some((evento) => evento.tipo === "fim" && evento.indice <= indice);
}

/** Valor legível para o painel de memória. */
export function formatarValor(valor: Value): string {
  switch (valor.tipo) {
    case "indefinido":
      return "—";
    case "logico":
      return valor.valor ? "verdadeiro" : "falso";
    case "texto":
      return valor.valor;
    case "vetor":
      return `[${valor.valor.map(formatarValor).join(", ")}]`;
    default:
      return String(valor.valor);
  }
}

export function normalizarSaida(texto: string): string {
  return texto
    .trim()
    .replace(/\s+/g, " ")
    .replace(/,/g, ".")
    .replace(/\.0+$/, "");
}

export function saidaCorresponde(previsao: string, resultado: RunResult): boolean {
  if (resultado.status !== "ok" || resultado.output.length === 0) return false;
  return normalizarSaida(previsao) === normalizarSaida(resultado.output.join(" "));
}
