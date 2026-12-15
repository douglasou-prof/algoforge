import { ParseError } from "./errors";
import type {
  BaseType,
  BinaryOp,
  Declaration,
  DeclaredType,
  Expr,
  Program,
  Statement,
  Token,
} from "./types";

const BASE_TYPES: BaseType[] = ["inteiro", "real", "texto", "logico"];
const COMPARISON_OPS: BinaryOp[] = ["=", "<>", "<", "<=", ">", ">="];

export function parse(tokens: Token[]): Program {
  return new Parser(tokens).parseProgram();
}

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  private peek(offset = 0): Token {
    const at = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[at] as Token;
  }

  private advance(): Token {
    const token = this.peek();
    this.pos += 1;
    return token;
  }

  private isEof(): boolean {
    return this.peek().type === "eof";
  }

  private checkKeyword(keyword: string): boolean {
    const token = this.peek();
    return token.type === "keyword" && token.value === keyword;
  }

  private matchKeyword(keyword: string): Token | null {
    if (!this.checkKeyword(keyword)) return null;
    return this.advance();
  }

  private expectKeyword(keyword: string): Token {
    const token = this.peek();
    if (!this.checkKeyword(keyword)) {
      throw new ParseError(`Esperado "${keyword}"`, token.line, token.column);
    }
    return this.advance();
  }

  private checkPunct(punct: string): boolean {
    const token = this.peek();
    return token.type === "punct" && token.value === punct;
  }

  private matchPunct(punct: string): boolean {
    if (!this.checkPunct(punct)) return false;
    this.advance();
    return true;
  }

  private expectPunct(punct: string): Token {
    const token = this.peek();
    if (!this.checkPunct(punct)) {
      throw new ParseError(`Esperado "${punct}"`, token.line, token.column);
    }
    return this.advance();
  }

  private matchOp(op: string): Token | null {
    const token = this.peek();
    if (token.type !== "op" || token.value !== op) return null;
    return this.advance();
  }

  private expectOp(op: string): Token {
    const token = this.peek();
    if (token.type !== "op" || token.value !== op) {
      throw new ParseError(`Esperado "${op}"`, token.line, token.column);
    }
    return this.advance();
  }

  private expectIdent(): Token {
    const token = this.peek();
    if (token.type !== "ident") {
      throw new ParseError("Nome de variável esperado", token.line, token.column);
    }
    return this.advance();
  }

  parseProgram(): Program {
    this.expectKeyword("algoritmo");
    const name = this.expectIdent();
    this.expectKeyword("var");

    const declarations: Declaration[] = [];
    while (!this.checkKeyword("inicio")) {
      if (this.isEof()) {
        throw new ParseError('Esperado "inicio"', this.peek().line, this.peek().column);
      }
      declarations.push(this.parseDeclaration());
    }

    this.expectKeyword("inicio");
    const body = this.parseBlock(new Set(["fim"]));
    this.expectKeyword("fim");

    if (!this.isEof()) {
      const token = this.peek();
      throw new ParseError(`Conteúdo inesperado após "fim": "${token.value}"`, token.line, token.column);
    }

    return { name: name.value, declarations, body };
  }

  private parseDeclaration(): Declaration {
    const name = this.expectIdent();
    this.expectPunct(":");
    const type = this.parseType();
    let initializer: Expr | undefined;
    if (this.matchOp("<-")) {
      initializer = this.parseExpression();
    }
    this.matchPunct(";");
    return { name: name.value, type, initializer, line: name.line, column: name.column };
  }

  private parseType(): DeclaredType {
    if (this.matchKeyword("vetor")) {
      this.expectPunct("[");
      const size = this.peek();
      if (size.type !== "number" || size.value.includes(".")) {
        throw new ParseError("Tamanho do vetor deve ser um número inteiro", size.line, size.column);
      }
      this.advance();
      this.expectPunct("]");
      this.expectKeyword("de");
      const base = this.parseBaseType();
      return { kind: "vetor", base, size: Number(size.value) };
    }
    return { kind: "base", base: this.parseBaseType() };
  }

  private parseBaseType(): BaseType {
    const token = this.peek();
    if (token.type === "keyword" && (BASE_TYPES as string[]).includes(token.value)) {
      this.advance();
      return token.value as BaseType;
    }
    throw new ParseError("Tipo esperado: inteiro, real, texto ou logico", token.line, token.column);
  }

  private parseBlock(stop: Set<string>): Statement[] {
    const statements: Statement[] = [];
    while (!this.isEof()) {
      const token = this.peek();
      if (token.type === "keyword" && stop.has(token.value)) break;
      statements.push(this.parseStatement());
    }
    return statements;
  }

  private parseStatement(): Statement {
    const token = this.peek();
    if (token.type === "keyword") {
      switch (token.value) {
        case "se":
          return this.parseIf();
        case "enquanto":
          return this.parseWhile();
        case "para":
          return this.parseFor();
        case "escreva":
          return this.parsePrint();
        case "leia":
          return this.parseRead();
        default:
          break;
      }
    }
    if (token.type === "ident") {
      return this.parseAssign();
    }
    throw new ParseError(
      `Comando inesperado "${token.value || "fim de arquivo"}"`,
      token.line,
      token.column,
    );
  }

  private parseAssign(): Statement {
    const name = this.expectIdent();
    let index: Expr | undefined;
    if (this.matchPunct("[")) {
      index = this.parseExpression();
      this.expectPunct("]");
    }
    this.expectOp("<-");
    const value = this.parseExpression();
    this.matchPunct(";");
    return { kind: "assign", name: name.value, index, value, line: name.line, column: name.column };
  }

  private parseIf(): Statement {
    const start = this.expectKeyword("se");
    const condition = this.parseExpression();
    this.expectKeyword("entao");
    const then = this.parseBlock(new Set(["senao", "fimse"]));
    let otherwise: Statement[] | undefined;
    if (this.matchKeyword("senao")) {
      otherwise = this.parseBlock(new Set(["fimse"]));
    }
    this.expectKeyword("fimse");
    this.matchPunct(";");
    return {
      kind: "if",
      condition,
      then,
      otherwise,
      line: start.line,
      column: start.column,
    };
  }

  private parseWhile(): Statement {
    const start = this.expectKeyword("enquanto");
    const condition = this.parseExpression();
    this.expectKeyword("faca");
    const body = this.parseBlock(new Set(["fimenquanto"]));
    this.expectKeyword("fimenquanto");
    this.matchPunct(";");
    return { kind: "while", condition, body, line: start.line, column: start.column };
  }

  private parseFor(): Statement {
    const start = this.expectKeyword("para");
    const variable = this.expectIdent();
    this.expectKeyword("de");
    const from = this.parseExpression();
    this.expectKeyword("ate");
    const to = this.parseExpression();
    let step: Expr | undefined;
    if (this.matchKeyword("passo")) {
      step = this.parseExpression();
    }
    this.expectKeyword("faca");
    const body = this.parseBlock(new Set(["fimpara"]));
    this.expectKeyword("fimpara");
    this.matchPunct(";");
    return {
      kind: "for",
      variable: variable.value,
      from,
      to,
      step,
      body,
      line: start.line,
      column: start.column,
    };
  }

  private parsePrint(): Statement {
    const start = this.expectKeyword("escreva");
    this.expectPunct("(");
    const value = this.parseExpression();
    this.expectPunct(")");
    this.matchPunct(";");
    return { kind: "print", value, line: start.line, column: start.column };
  }

  private parseRead(): Statement {
    const start = this.expectKeyword("leia");
    this.expectPunct("(");
    const name = this.expectIdent();
    this.expectPunct(")");
    this.matchPunct(";");
    return { kind: "read", name: name.value, line: start.line, column: start.column };
  }

  private parseExpression(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    let token = this.matchKeyword("ou");
    while (token) {
      const right = this.parseAnd();
      left = { kind: "binary", op: "ou", left, right, line: token.line, column: token.column };
      token = this.matchKeyword("ou");
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    let token = this.matchKeyword("e");
    while (token) {
      const right = this.parseNot();
      left = { kind: "binary", op: "e", left, right, line: token.line, column: token.column };
      token = this.matchKeyword("e");
    }
    return left;
  }

  private parseNot(): Expr {
    const token = this.matchKeyword("nao");
    if (token) {
      return { kind: "unary", op: "nao", operand: this.parseNot(), line: token.line, column: token.column };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    let left = this.parseAdditive();
    const token = this.peek();
    if (token.type === "op" && (COMPARISON_OPS as string[]).includes(token.value)) {
      this.advance();
      const right = this.parseAdditive();
      left = {
        kind: "binary",
        op: token.value as BinaryOp,
        left,
        right,
        line: token.line,
        column: token.column,
      };
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (true) {
      const token = this.peek();
      if (token.type !== "op" || (token.value !== "+" && token.value !== "-")) break;
      this.advance();
      const right = this.parseMultiplicative();
      left = { kind: "binary", op: token.value as BinaryOp, left, right, line: token.line, column: token.column };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (true) {
      const token = this.peek();
      const isOp = token.type === "op" && (token.value === "*" || token.value === "/");
      const isKeywordOp = token.type === "keyword" && (token.value === "div" || token.value === "mod");
      if (!isOp && !isKeywordOp) break;
      this.advance();
      const right = this.parseUnary();
      left = {
        kind: "binary",
        op: token.value as BinaryOp,
        left,
        right,
        line: token.line,
        column: token.column,
      };
    }
    return left;
  }

  private parseUnary(): Expr {
    const token = this.matchOp("-");
    if (token) {
      return { kind: "unary", op: "-", operand: this.parseUnary(), line: token.line, column: token.column };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Expr {
    const token = this.peek();

    if (token.type === "number") {
      this.advance();
      return {
        kind: "number",
        value: Number(token.value),
        isReal: token.value.includes("."),
        line: token.line,
        column: token.column,
      };
    }

    if (token.type === "string") {
      this.advance();
      return { kind: "string", value: token.value, line: token.line, column: token.column };
    }

    if (token.type === "keyword" && (token.value === "verdadeiro" || token.value === "falso")) {
      this.advance();
      return {
        kind: "boolean",
        value: token.value === "verdadeiro",
        line: token.line,
        column: token.column,
      };
    }

    if (token.type === "ident") {
      this.advance();
      if (this.matchPunct("[")) {
        const index = this.parseExpression();
        this.expectPunct("]");
        return { kind: "index", name: token.value, index, line: token.line, column: token.column };
      }
      return { kind: "var", name: token.value, line: token.line, column: token.column };
    }

    if (token.type === "punct" && token.value === "(") {
      this.advance();
      const expression = this.parseExpression();
      this.expectPunct(")");
      return expression;
    }

    throw new ParseError("Expressão esperada", token.line, token.column);
  }
}
