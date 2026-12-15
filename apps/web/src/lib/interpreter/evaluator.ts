import { RuntimeError } from "./errors";
import type {
  BaseType,
  BinaryOp,
  Declaration,
  DeclaredType,
  Expr,
  InputValue,
  Program,
  RunOptions,
  RunResult,
  Statement,
  TraceEvent,
  TraceStep,
  Value,
} from "./types";

const DEFAULT_STEP_LIMIT = 10_000;
const NUMERIC_OPS: BinaryOp[] = ["+", "-", "*", "/", "div", "mod"];
const COMPARISON_OPS = new Set<BinaryOp>(["=", "<>", "<", "<=", ">", ">="]);

interface Binding {
  decl: DeclaredType;
  value: Value;
}

type BinaryExpr = Extract<Expr, { kind: "binary" }>;

export class Interpreter {
  private readonly events: TraceEvent[] = [];
  private readonly output: string[] = [];
  private readonly env = new Map<string, Binding>();
  private readonly stepLimit: number;
  private readonly inputs: RunOptions["inputs"];
  private steps = 0;
  private inputIndex = 0;

  constructor(options: RunOptions = {}) {
    this.stepLimit = options.stepLimit ?? DEFAULT_STEP_LIMIT;
    this.inputs = options.inputs;
  }

  execute(program: Program): RunResult {
    try {
      for (const declaration of program.declarations) {
        this.declare(declaration);
      }
      for (const statement of program.body) {
        this.exec(statement);
      }
      this.pushEnd("ok");
      return { events: this.events, output: this.output, status: "ok" };
    } catch (error) {
      if (!(error instanceof RuntimeError)) throw error;
      this.events.push({
        tipo: "erro",
        indice: this.events.length,
        linha: error.line,
        coluna: error.column,
        classe: error.classe,
        mensagem: error.message,
      });
      const status = error.classe === "limite_passos" ? "limite_passos" : "erro";
      this.pushEnd(status);
      return {
        events: this.events,
        output: this.output,
        status,
        error: {
          classe: error.classe,
          mensagem: error.message,
          linha: error.line,
          coluna: error.column,
        },
      };
    }
  }

  private pushEnd(motivo: "ok" | "limite_passos" | "erro"): void {
    this.events.push({ tipo: "fim", indice: this.events.length, motivo });
  }

  private declare(declaration: Declaration): void {
    if (this.env.has(declaration.name)) {
      throw new RuntimeError(
        "variavel",
        `Variável "${declaration.name}" já declarada`,
        declaration.line,
        declaration.column,
      );
    }

    if (declaration.type.kind === "vetor") {
      if (declaration.initializer) {
        throw new RuntimeError(
          "tipo",
          "Vetor não aceita valor inicial na declaração",
          declaration.line,
          declaration.column,
        );
      }
      if (declaration.type.size <= 0) {
        throw new RuntimeError(
          "tipo",
          "Tamanho do vetor deve ser positivo",
          declaration.line,
          declaration.column,
        );
      }
      const vectorType = declaration.type;
      const value: Value = {
        tipo: "vetor",
        valor: Array.from({ length: vectorType.size }, () => defaultValue()),
      };
      this.env.set(declaration.name, { decl: declaration.type, value });
      return;
    }

    const value = declaration.initializer
      ? this.coerce(
          this.evaluate(declaration.initializer),
          declaration.type.base,
          declaration.line,
          declaration.column,
        )
      : defaultValue();
    this.env.set(declaration.name, { decl: declaration.type, value });
  }

  private exec(statement: Statement): void {
    switch (statement.kind) {
      case "assign": {
        const value = this.evaluate(statement.value);
        this.assign(statement.name, value, statement.line, statement.column, statement.index);
        this.tick(statement.line, statement.column);
        return;
      }

      case "if": {
        const condition = this.evaluate(statement.condition);
        const value = this.asBoolean(condition, statement.condition.line, statement.condition.column);
        this.tick(statement.line, statement.column, {
          expressao: exprToString(statement.condition),
          valor: value,
        });
        const branch = value ? statement.then : (statement.otherwise ?? []);
        for (const inner of branch) this.exec(inner);
        return;
      }

      case "while": {
        for (;;) {
          const condition = this.evaluate(statement.condition);
          const value = this.asBoolean(condition, statement.condition.line, statement.condition.column);
          this.tick(statement.line, statement.column, {
            expressao: exprToString(statement.condition),
            valor: value,
          });
          if (!value) return;
          for (const inner of statement.body) this.exec(inner);
        }
      }

      case "for": {
        const from = this.asInteger(this.evaluate(statement.from), statement.from.line, statement.from.column);
        const to = this.asInteger(this.evaluate(statement.to), statement.to.line, statement.to.column);
        const step = statement.step
          ? this.asInteger(this.evaluate(statement.step), statement.step.line, statement.step.column)
          : 1;
        if (step === 0) {
          throw new RuntimeError("tipo", 'O passo do "para" não pode ser zero', statement.line, statement.column);
        }

        const binding = this.env.get(statement.variable);
        if (!binding) {
          throw new RuntimeError(
            "variavel",
            `Variável "${statement.variable}" não declarada`,
            statement.line,
            statement.column,
          );
        }
        if (binding.decl.kind !== "base" || binding.decl.base !== "inteiro") {
          throw new RuntimeError(
            "tipo",
            `A variável "${statement.variable}" do "para" deve ser inteiro`,
            statement.line,
            statement.column,
          );
        }

        let current = from;
        this.assign(statement.variable, { tipo: "inteiro", valor: current }, statement.line, statement.column);

        for (;;) {
          const condition = step > 0 ? current <= to : current >= to;
          this.tick(statement.line, statement.column, {
            expressao: step > 0 ? `${statement.variable} <= ${to}` : `${statement.variable} >= ${to}`,
            valor: condition,
          });
          if (!condition) return;
          for (const inner of statement.body) this.exec(inner);
          current += step;
          this.assign(statement.variable, { tipo: "inteiro", valor: current }, statement.line, statement.column);
        }
      }

      case "print": {
        const value = this.evaluate(statement.value);
        const text = valueToString(value);
        this.output.push(text);
        this.events.push({
          tipo: "saida",
          indice: this.events.length,
          linha: statement.line,
          valor: text,
        });
        this.tick(statement.line, statement.column);
        return;
      }

      case "read": {
        const value = this.nextInput(statement.name, statement.line, statement.column);
        this.assign(statement.name, value, statement.line, statement.column);
        this.tick(statement.line, statement.column);
        return;
      }
    }
  }

  private tick(line: number, column: number, condicao?: TraceStep["condicao"]): void {
    this.steps += 1;
    if (this.steps > this.stepLimit) {
      throw new RuntimeError(
        "limite_passos",
        `Limite de ${this.stepLimit} passos atingido`,
        line,
        column,
      );
    }
    const event: TraceStep = {
      tipo: "passo",
      indice: this.events.length,
      linha: line,
      coluna: column,
      variaveis: this.snapshot(),
    };
    if (condicao) event.condicao = condicao;
    this.events.push(event);
  }

  private snapshot(): Record<string, Value> {
    const snapshot: Record<string, Value> = {};
    for (const [name, binding] of this.env) {
      snapshot[name] = cloneValue(binding.value);
    }
    return snapshot;
  }

  private assign(
    name: string,
    value: Value,
    line: number,
    column: number,
    indexExpr?: Expr,
  ): void {
    const binding = this.env.get(name);
    if (!binding) {
      throw new RuntimeError("variavel", `Variável "${name}" não declarada`, line, column);
    }

    if (binding.decl.kind === "vetor") {
      if (!indexExpr) {
        throw new RuntimeError("tipo", `"${name}" é um vetor; use um índice`, line, column);
      }
      const index = this.asInteger(this.evaluate(indexExpr), indexExpr.line, indexExpr.column);
      const vector = binding.value as { tipo: "vetor"; valor: Value[] };
      if (index < 0 || index >= vector.valor.length) {
        throw new RuntimeError(
          "indice",
          `Índice ${index} fora do limite do vetor "${name}" (0 a ${vector.valor.length - 1})`,
          line,
          column,
        );
      }
      vector.valor[index] = this.coerce(value, binding.decl.base, line, column);
      return;
    }

    if (indexExpr) {
      throw new RuntimeError("tipo", `"${name}" não é um vetor`, line, column);
    }
    binding.value = this.coerce(value, binding.decl.base, line, column);
  }

  private coerce(value: Value, base: BaseType, line: number, column: number): Value {
    if (value.tipo === "indefinido") {
      throw new RuntimeError("variavel", "Variável usada antes de receber valor", line, column);
    }
    if (base === "real") {
      if (value.tipo === "real") return value;
      if (value.tipo === "inteiro") return { tipo: "real", valor: value.valor };
      throw new RuntimeError("tipo", `Esperado real, recebido ${value.tipo}`, line, column);
    }
    if (value.tipo !== base) {
      throw new RuntimeError("tipo", `Esperado ${base}, recebido ${value.tipo}`, line, column);
    }
    return value;
  }

  private asBoolean(value: Value, line: number, column: number): boolean {
    if (value.tipo !== "logico") {
      throw new RuntimeError("tipo", `Condição deve ser logica, recebido ${value.tipo}`, line, column);
    }
    return value.valor;
  }

  private asInteger(value: Value, line: number, column: number): number {
    if (value.tipo !== "inteiro") {
      throw new RuntimeError("tipo", `Esperado inteiro, recebido ${value.tipo}`, line, column);
    }
    return value.valor;
  }

  private nextInput(name: string, line: number, column: number): Value {
    let raw: InputValue | undefined;
    if (Array.isArray(this.inputs)) {
      raw = this.inputs[this.inputIndex];
      this.inputIndex += 1;
    } else if (this.inputs) {
      raw = this.inputs[name];
    }

    if (raw === undefined) {
      throw new RuntimeError("entrada", `Entrada ausente para "${name}"`, line, column);
    }
    if (typeof raw === "number") {
      return Number.isInteger(raw)
        ? { tipo: "inteiro", valor: raw }
        : { tipo: "real", valor: raw };
    }
    if (typeof raw === "boolean") {
      return { tipo: "logico", valor: raw };
    }
    return { tipo: "texto", valor: raw };
  }

  private evaluate(expr: Expr): Value {
    switch (expr.kind) {
      case "number":
        return expr.isReal
          ? { tipo: "real", valor: expr.value }
          : { tipo: "inteiro", valor: expr.value };

      case "string":
        return { tipo: "texto", valor: expr.value };

      case "boolean":
        return { tipo: "logico", valor: expr.value };

      case "var": {
        const binding = this.env.get(expr.name);
        if (!binding) {
          throw new RuntimeError("variavel", `Variável "${expr.name}" não declarada`, expr.line, expr.column);
        }
        if (binding.value.tipo === "indefinido") {
          throw new RuntimeError(
            "variavel",
            `Variável "${expr.name}" usada antes de receber valor`,
            expr.line,
            expr.column,
          );
        }
        return binding.value;
      }

      case "index": {
        const binding = this.env.get(expr.name);
        if (!binding) {
          throw new RuntimeError("variavel", `Variável "${expr.name}" não declarada`, expr.line, expr.column);
        }
        if (binding.decl.kind !== "vetor") {
          throw new RuntimeError("tipo", `"${expr.name}" não é um vetor`, expr.line, expr.column);
        }
        const index = this.asInteger(this.evaluate(expr.index), expr.index.line, expr.index.column);
        const vector = binding.value as { tipo: "vetor"; valor: Value[] };
        if (index < 0 || index >= vector.valor.length) {
          throw new RuntimeError(
            "indice",
            `Índice ${index} fora do limite do vetor "${expr.name}" (0 a ${vector.valor.length - 1})`,
            expr.line,
            expr.column,
          );
        }
        const element = vector.valor[index] as Value;
        if (element.tipo === "indefinido") {
          throw new RuntimeError(
            "variavel",
            `Elemento ${index} do vetor "${expr.name}" usado antes de receber valor`,
            expr.line,
            expr.column,
          );
        }
        return element;
      }

      case "unary": {
        const operand = this.evaluate(expr.operand);
        if (expr.op === "-") {
          if (operand.tipo === "inteiro") return { tipo: "inteiro", valor: -operand.valor };
          if (operand.tipo === "real") return { tipo: "real", valor: -operand.valor };
          throw new RuntimeError("tipo", `Operador "-" espera número, recebido ${operand.tipo}`, expr.line, expr.column);
        }
        if (operand.tipo !== "logico") {
          throw new RuntimeError("tipo", `Operador "nao" espera logico, recebido ${operand.tipo}`, expr.line, expr.column);
        }
        return { tipo: "logico", valor: !operand.valor };
      }

      case "binary":
        return this.evaluateBinary(expr);
    }
  }

  private evaluateBinary(expr: BinaryExpr): Value {
    if (expr.op === "e" || expr.op === "ou") {
      const left = this.evaluate(expr.left);
      if (left.tipo !== "logico") {
        throw new RuntimeError("tipo", `Operador "${expr.op}" espera logico, recebido ${left.tipo}`, expr.line, expr.column);
      }
      if (expr.op === "e" && !left.valor) return { tipo: "logico", valor: false };
      if (expr.op === "ou" && left.valor) return { tipo: "logico", valor: true };
      const right = this.evaluate(expr.right);
      if (right.tipo !== "logico") {
        throw new RuntimeError("tipo", `Operador "${expr.op}" espera logico, recebido ${right.tipo}`, expr.line, expr.column);
      }
      return { tipo: "logico", valor: right.valor };
    }

    const left = this.evaluate(expr.left);
    const right = this.evaluate(expr.right);

    if (expr.op === "+" && left.tipo === "texto" && right.tipo === "texto") {
      return { tipo: "texto", valor: left.valor + right.valor };
    }

    if (NUMERIC_OPS.includes(expr.op)) {
      if (!isNumeric(left) || !isNumeric(right)) {
        throw new RuntimeError(
          "tipo",
          `Operador "${expr.op}" espera números, recebido ${left.tipo} e ${right.tipo}`,
          expr.line,
          expr.column,
        );
      }
      if (expr.op === "/" || expr.op === "div" || expr.op === "mod") {
        if (right.valor === 0) {
          throw new RuntimeError("divisao_por_zero", "Divisão por zero", expr.line, expr.column);
        }
      }
      if (expr.op === "div" || expr.op === "mod") {
        if (left.tipo !== "inteiro" || right.tipo !== "inteiro") {
          throw new RuntimeError("tipo", `Operador "${expr.op}" espera inteiros`, expr.line, expr.column);
        }
        return {
          tipo: "inteiro",
          valor: expr.op === "div" ? Math.trunc(left.valor / right.valor) : left.valor % right.valor,
        };
      }
      const result = applyArithmetic(expr.op, left.valor, right.valor);
      const real = left.tipo === "real" || right.tipo === "real" || expr.op === "/";
      return real ? { tipo: "real", valor: result } : { tipo: "inteiro", valor: result };
    }

    if (COMPARISON_OPS.has(expr.op)) {
      if (isNumeric(left) && isNumeric(right)) {
        return { tipo: "logico", valor: compare(expr.op, left.valor, right.valor) };
      }
      if (left.tipo === "texto" && right.tipo === "texto") {
        return { tipo: "logico", valor: compare(expr.op, left.valor, right.valor) };
      }
      if (left.tipo === "logico" && right.tipo === "logico" && (expr.op === "=" || expr.op === "<>")) {
        return { tipo: "logico", valor: compare(expr.op, left.valor, right.valor) };
      }
      throw new RuntimeError(
        "tipo",
        `Não é possível comparar ${left.tipo} com ${right.tipo}`,
        expr.line,
        expr.column,
      );
    }

    throw new RuntimeError("tipo", `Operador desconhecido "${expr.op}"`, expr.line, expr.column);
  }
}

function defaultValue(): Value {
  return { tipo: "indefinido", valor: null };
}

function cloneValue(value: Value): Value {
  if (value.tipo === "vetor") {
    return { tipo: "vetor", valor: value.valor.map(cloneValue) };
  }
  return { ...value };
}

function isNumeric(value: Value): value is { tipo: "inteiro" | "real"; valor: number } {
  return value.tipo === "inteiro" || value.tipo === "real";
}

function applyArithmetic(op: BinaryOp, left: number, right: number): number {
  switch (op) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      return left / right;
    default:
      throw new Error(`Operador aritmético inesperado: ${op}`);
  }
}

function compare(op: BinaryOp, left: number | string | boolean, right: number | string | boolean): boolean {
  switch (op) {
    case "=":
      return left === right;
    case "<>":
      return left !== right;
    case "<":
      return (left as number) < (right as number);
    case "<=":
      return (left as number) <= (right as number);
    case ">":
      return (left as number) > (right as number);
    case ">=":
      return (left as number) >= (right as number);
    default:
      return false;
  }
}

export function valueToString(value: Value): string {
  switch (value.tipo) {
    case "inteiro":
      return String(value.valor);
    case "real":
      return String(value.valor);
    case "texto":
      return value.valor;
    case "logico":
      return value.valor ? "verdadeiro" : "falso";
    case "indefinido":
      return "—";
    case "vetor":
      return `[${value.valor.map(valueToString).join(", ")}]`;
  }
}

export function exprToString(expr: Expr): string {
  switch (expr.kind) {
    case "number":
      return expr.isReal ? expr.value.toFixed(1) : String(expr.value);
    case "string":
      return `"${expr.value}"`;
    case "boolean":
      return expr.value ? "verdadeiro" : "falso";
    case "var":
      return expr.name;
    case "index":
      return `${expr.name}[${exprToString(expr.index)}]`;
    case "unary":
      return expr.op === "-" ? `-${exprToString(expr.operand)}` : `nao ${exprToString(expr.operand)}`;
    case "binary":
      return `(${exprToString(expr.left)} ${expr.op} ${exprToString(expr.right)})`;
  }
}
