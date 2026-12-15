export type TokenType = "keyword" | "ident" | "number" | "string" | "op" | "punct" | "eof";

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export type BaseType = "inteiro" | "real" | "texto" | "logico";

export type DeclaredType =
  | { kind: "base"; base: BaseType }
  | { kind: "vetor"; base: BaseType; size: number };

export type BinaryOp =
  | "+"
  | "-"
  | "*"
  | "/"
  | "div"
  | "mod"
  | "="
  | "<>"
  | "<"
  | "<="
  | ">"
  | ">="
  | "e"
  | "ou";

export type Expr =
  | { kind: "number"; value: number; isReal: boolean; line: number; column: number }
  | { kind: "string"; value: string; line: number; column: number }
  | { kind: "boolean"; value: boolean; line: number; column: number }
  | { kind: "var"; name: string; line: number; column: number }
  | { kind: "index"; name: string; index: Expr; line: number; column: number }
  | { kind: "unary"; op: "-" | "nao"; operand: Expr; line: number; column: number }
  | { kind: "binary"; op: BinaryOp; left: Expr; right: Expr; line: number; column: number };

export type Statement =
  | { kind: "assign"; name: string; index?: Expr; value: Expr; line: number; column: number }
  | { kind: "if"; condition: Expr; then: Statement[]; otherwise?: Statement[]; line: number; column: number }
  | { kind: "while"; condition: Expr; body: Statement[]; line: number; column: number }
  | {
      kind: "for";
      variable: string;
      from: Expr;
      to: Expr;
      step?: Expr;
      body: Statement[];
      line: number;
      column: number;
    }
  | { kind: "print"; value: Expr; line: number; column: number }
  | { kind: "read"; name: string; line: number; column: number };

export interface Declaration {
  name: string;
  type: DeclaredType;
  initializer?: Expr;
  line: number;
  column: number;
}

export interface Program {
  name: string;
  declarations: Declaration[];
  body: Statement[];
}

export type Value =
  | { tipo: "inteiro"; valor: number }
  | { tipo: "real"; valor: number }
  | { tipo: "texto"; valor: string }
  | { tipo: "logico"; valor: boolean }
  | { tipo: "indefinido"; valor: null }
  | { tipo: "vetor"; valor: Value[] };

export interface TraceStep {
  tipo: "passo";
  indice: number;
  linha: number;
  coluna: number;
  variaveis: Record<string, Value>;
  condicao?: { expressao: string; valor: boolean };
}

export interface TraceOutput {
  tipo: "saida";
  indice: number;
  linha: number;
  valor: string;
}

export interface TraceError {
  tipo: "erro";
  indice: number;
  linha: number;
  coluna: number;
  classe: ErroClasse;
  mensagem: string;
}

export interface TraceEnd {
  tipo: "fim";
  indice: number;
  motivo: "ok" | "limite_passos" | "erro";
}

export type TraceEvent = TraceStep | TraceOutput | TraceError | TraceEnd;

export type ErroClasse =
  | "sintaxe"
  | "tipo"
  | "divisao_por_zero"
  | "indice"
  | "limite_passos"
  | "entrada"
  | "variavel";

export type InputValue = number | string | boolean;

export interface RunOptions {
  stepLimit?: number;
  inputs?: Record<string, InputValue> | InputValue[];
}

export interface RunResult {
  events: TraceEvent[];
  output: string[];
  status: "ok" | "erro" | "limite_passos";
  error?: { classe: ErroClasse; mensagem: string; linha: number; coluna: number };
}
