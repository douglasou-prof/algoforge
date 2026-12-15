import type { ErroClasse } from "./types";

export class ParseError extends Error {
  override name = "ParseError";

  constructor(
    message: string,
    public line: number,
    public column: number,
  ) {
    super(message);
  }
}

export class RuntimeError extends Error {
  override name = "RuntimeError";

  constructor(
    public classe: ErroClasse,
    message: string,
    public line: number,
    public column: number,
  ) {
    super(message);
  }
}
