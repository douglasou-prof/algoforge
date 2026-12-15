import { ParseError } from "./errors";
import type { Token, TokenType } from "./types";

const KEYWORDS = new Set([
  "algoritmo",
  "var",
  "inicio",
  "fim",
  "se",
  "entao",
  "senao",
  "fimse",
  "enquanto",
  "faca",
  "fimenquanto",
  "para",
  "de",
  "ate",
  "passo",
  "fimpara",
  "escreva",
  "leia",
  "inteiro",
  "real",
  "texto",
  "logico",
  "vetor",
  "e",
  "ou",
  "nao",
  "verdadeiro",
  "falso",
  "div",
  "mod",
]);

const TWO_CHAR_OPS = new Set(["<-", "<>", "<=", ">="]);
const ONE_CHAR_OPS = new Set(["+", "-", "*", "/", "=", "<", ">"]);
const PUNCT = new Set([":", ";", ",", ".", "(", ")", "[", "]"]);

function isDigit(char: string): boolean {
  return char >= "0" && char <= "9";
}

function isIdentStart(char: string): boolean {
  return /[A-Za-zÀ-ÖØ-öø-ÿ_]/.test(char);
}

function isIdentPart(char: string): boolean {
  return /[A-Za-zÀ-ÖØ-öø-ÿ0-9_]/.test(char);
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;
  let column = 1;

  const push = (type: TokenType, value: string, atLine: number, atColumn: number): void => {
    tokens.push({ type, value, line: atLine, column: atColumn });
  };

  while (index < source.length) {
    const char = source[index] as string;

    if (char === "\n") {
      line += 1;
      column = 1;
      index += 1;
      continue;
    }

    if (char === " " || char === "\t" || char === "\r") {
      index += 1;
      column += 1;
      continue;
    }

    if (char === "/" && source[index + 1] === "/") {
      while (index < source.length && source[index] !== "\n") {
        index += 1;
        column += 1;
      }
      continue;
    }

    if (char === '"') {
      const startLine = line;
      const startColumn = column;
      index += 1;
      column += 1;
      let value = "";
      let closed = false;
      while (index < source.length) {
        const current = source[index] as string;
        if (current === '"') {
          index += 1;
          column += 1;
          closed = true;
          break;
        }
        if (current === "\\") {
          const next = source[index + 1];
          if (next === "n") value += "\n";
          else if (next === "t") value += "\t";
          else if (next === '"') value += '"';
          else if (next === "\\") value += "\\";
          else value += next ?? "";
          index += 2;
          column += 2;
          continue;
        }
        if (current === "\n") {
          throw new ParseError("Texto não fechado antes do fim da linha", startLine, startColumn);
        }
        value += current;
        index += 1;
        column += 1;
      }
      if (!closed) {
        throw new ParseError("Texto não fechado", startLine, startColumn);
      }
      push("string", value, startLine, startColumn);
      continue;
    }

    if (isDigit(char)) {
      const startLine = line;
      const startColumn = column;
      let raw = "";
      while (index < source.length && isDigit(source[index] as string)) {
        raw += source[index];
        index += 1;
        column += 1;
      }
      if (source[index] === "." && isDigit(source[index + 1] as string)) {
        raw += ".";
        index += 1;
        column += 1;
        while (index < source.length && isDigit(source[index] as string)) {
          raw += source[index];
          index += 1;
          column += 1;
        }
      }
      push("number", raw, startLine, startColumn);
      continue;
    }

    if (isIdentStart(char)) {
      const startLine = line;
      const startColumn = column;
      let raw = "";
      while (index < source.length && isIdentPart(source[index] as string)) {
        raw += source[index];
        index += 1;
        column += 1;
      }
      const lower = raw.toLowerCase();
      if (KEYWORDS.has(lower)) {
        push("keyword", lower, startLine, startColumn);
      } else {
        push("ident", raw, startLine, startColumn);
      }
      continue;
    }

    const pair = source.slice(index, index + 2);
    if (TWO_CHAR_OPS.has(pair)) {
      push("op", pair, line, column);
      index += 2;
      column += 2;
      continue;
    }

    if (ONE_CHAR_OPS.has(char)) {
      push("op", char, line, column);
      index += 1;
      column += 1;
      continue;
    }

    if (PUNCT.has(char)) {
      push("punct", char, line, column);
      index += 1;
      column += 1;
      continue;
    }

    throw new ParseError(`Caractere inesperado "${char}"`, line, column);
  }

  push("eof", "", line, column);
  return tokens;
}
