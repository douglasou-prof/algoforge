import { ParseError } from "./errors";
import { Interpreter } from "./evaluator";
import { parse } from "./parser";
import { tokenize } from "./tokenizer";
import type { RunOptions, RunResult } from "./types";

export { parse } from "./parser";
export { tokenize } from "./tokenizer";
export { exprToString, valueToString } from "./evaluator";
export { ParseError, RuntimeError } from "./errors";
export * from "./types";

export function run(source: string, options: RunOptions = {}): RunResult {
  let program;
  try {
    program = parse(tokenize(source));
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    return {
      events: [
        {
          tipo: "erro",
          indice: 0,
          linha: error.line,
          coluna: error.column,
          classe: "sintaxe",
          mensagem: error.message,
        },
        { tipo: "fim", indice: 1, motivo: "erro" },
      ],
      output: [],
      status: "erro",
      error: {
        classe: "sintaxe",
        mensagem: error.message,
        linha: error.line,
        coluna: error.column,
      },
    };
  }
  return new Interpreter(options).execute(program);
}
