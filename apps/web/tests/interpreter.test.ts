import { describe, expect, it } from "vitest";
import { ParseError, parse, run, tokenize } from "../src/lib/interpreter";
import type { RunResult, TraceStep, Value } from "../src/lib/interpreter";

const SOMA = `
algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  n <- 5
  i <- 1
  soma <- 0
  enquanto i <= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;

function steps(result: RunResult): TraceStep[] {
  return result.events.filter((event): event is TraceStep => event.tipo === "passo");
}

function lastStep(result: RunResult): TraceStep {
  const list = steps(result);
  const step = list[list.length - 1];
  if (!step) throw new Error("Nenhum passo gerado");
  return step;
}

function variable(step: TraceStep, name: string): Value {
  const value = step.variaveis[name];
  if (!value) throw new Error(`Variável ${name} ausente no passo`);
  return value;
}

describe("tokenizador", () => {
  it("reconhece palavras-chave, operadores e texto", () => {
    const tokens = tokenize('se x <= 10 entao escreva("oi") fimse');
    expect(tokens.map((token) => token.value)).toEqual([
      "se",
      "x",
      "<=",
      "10",
      "entao",
      "escreva",
      "(",
      "oi",
      ")",
      "fimse",
      "",
    ]);
    expect(tokens[2]?.type).toBe("op");
    expect(tokens[7]?.type).toBe("string");
  });

  it("ignora comentários e conta linhas", () => {
    const tokens = tokenize("// primeiro\nx <- 1 // fim");
    expect(tokens[0]).toMatchObject({ type: "ident", value: "x", line: 2 });
    expect(tokens[1]).toMatchObject({ type: "op", value: "<-", line: 2 });
  });

  it("aceita identificadores com acento", () => {
    const tokens = tokenize("média <- 7");
    expect(tokens[0]?.value).toBe("média");
  });
});

describe("parser", () => {
  it("respeita a precedência de multiplicação sobre soma", () => {
    const program = parse(tokenize("algoritmo a\nvar\ninicio\n  escreva(2 + 3 * 4)\nfim"));
    const statement = program.body[0];
    expect(statement?.kind).toBe("print");
    if (statement?.kind === "print") {
      expect(statement.value.kind).toBe("binary");
      if (statement.value.kind === "binary") {
        expect(statement.value.op).toBe("+");
        expect(statement.value.right.kind).toBe("binary");
      }
    }
  });

  it("rejeita programa sem fim", () => {
    expect(() => parse(tokenize("algoritmo a\nvar\ninicio\n  escreva(1)"))).toThrow(ParseError);
  });
});

describe("interpretador", () => {
  it("executa o laço de soma e chega a 15", () => {
    const result = run(SOMA);
    expect(result.status).toBe("ok");
    expect(result.output).toEqual(["15"]);
    expect(variable(lastStep(result), "soma")).toEqual({ tipo: "inteiro", valor: 15 });
    expect(variable(lastStep(result), "i")).toEqual({ tipo: "inteiro", valor: 6 });
  });

  it("registra condição em cada verificação do enquanto", () => {
    const result = run(SOMA);
    const conditions = steps(result).filter((step) => step.condicao);
    expect(conditions).toHaveLength(6);
    expect(conditions[0]?.condicao?.valor).toBe(true);
    expect(conditions[5]?.condicao?.valor).toBe(false);
    expect(conditions[5]?.condicao?.expressao).toContain("<=");
  });

  it("escolhe o ramo do se/senão", () => {
    const program = `
algoritmo media
var
  nota: inteiro
inicio
  leia(nota)
  se nota >= 7 entao
    escreva("aprovado")
  senao
    escreva("reprovado")
  fimse
fim
`;
    expect(run(program, { inputs: { nota: 8 } }).output).toEqual(["aprovado"]);
    expect(run(program, { inputs: { nota: 5 } }).output).toEqual(["reprovado"]);
  });

  it("executa o para com passo positivo", () => {
    const program = `
algoritmo contagem
var
  i: inteiro
inicio
  para i de 1 ate 3 faca
    escreva(i)
  fimpara
fim
`;
    expect(run(program).output).toEqual(["1", "2", "3"]);
  });

  it("executa o para com passo maior que um", () => {
    const program = `
algoritmo impares
var
  i: inteiro
inicio
  para i de 1 ate 5 passo 2 faca
    escreva(i)
  fimpara
fim
`;
    expect(run(program).output).toEqual(["1", "3", "5"]);
  });

  it("lê e escreve vetores", () => {
    const program = `
algoritmo lista
var
  v: vetor[3] de inteiro
inicio
  v[0] <- 10
  v[1] <- 20
  v[2] <- 30
  escreva(v[0] + v[1] + v[2])
fim
`;
    const result = run(program);
    expect(result.output).toEqual(["60"]);
    expect(variable(lastStep(result), "v")).toEqual({
      tipo: "vetor",
      valor: [
        { tipo: "inteiro", valor: 10 },
        { tipo: "inteiro", valor: 20 },
        { tipo: "inteiro", valor: 30 },
      ],
    });
  });

  it("converte inteiro em real na atribuição", () => {
    const program = `
algoritmo conversao
var
  x: real
inicio
  x <- 2
  escreva(x)
fim
`;
    const result = run(program);
    expect(result.status).toBe("ok");
    expect(variable(lastStep(result), "x")).toEqual({ tipo: "real", valor: 2 });
  });

  it("rejeita real em variável inteira", () => {
    const result = run("algoritmo a\nvar\n  x: inteiro\ninicio\n  x <- 1.5\nfim");
    expect(result.status).toBe("erro");
    expect(result.error?.classe).toBe("tipo");
  });

  it("rejeita divisão por zero", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(1 div 0)\nfim");
    expect(result.status).toBe("erro");
    expect(result.error?.classe).toBe("divisao_por_zero");
  });

  it("rejeita índice fora do vetor", () => {
    const result = run("algoritmo a\nvar\n  v: vetor[2] de inteiro\ninicio\n  escreva(v[2])\nfim");
    expect(result.status).toBe("erro");
    expect(result.error?.classe).toBe("indice");
  });

  it("para no limite de passos sem travar", () => {
    const result = run("algoritmo a\nvar\ninicio\n  enquanto verdadeiro faca\n  fimenquanto\nfim", {
      stepLimit: 50,
    });
    expect(result.status).toBe("limite_passos");
    expect(steps(result)).toHaveLength(50);
    expect(result.events[result.events.length - 1]).toMatchObject({ tipo: "fim", motivo: "limite_passos" });
  });

  it("avalia precedência aritmética", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(2 + 3 * 4)\nfim");
    expect(result.output).toEqual(["14"]);
  });

  it("calcula divisão real", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(7 / 2)\nfim");
    expect(result.output).toEqual(["3.5"]);
  });

  it("concatena textos", () => {
    const result = run('algoritmo a\nvar\ninicio\n  escreva("Oi, " + "mundo")\nfim');
    expect(result.output).toEqual(["Oi, mundo"]);
  });

  it("faz curto-circuito em e/ou", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(falso e (1 div 0 = 1))\nfim");
    expect(result.status).toBe("ok");
    expect(result.output).toEqual(["falso"]);
  });

  it("aplica nao sobre comparação", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(nao 1 = 2)\nfim");
    expect(result.output).toEqual(["verdadeiro"]);
  });

  it("lê entradas em sequência quando recebe lista", () => {
    const program = `
algoritmo soma
var
  a: inteiro
  b: inteiro
inicio
  leia(a)
  leia(b)
  escreva(a + b)
fim
`;
    expect(run(program, { inputs: [4, 6] }).output).toEqual(["10"]);
  });

  it("acusa entrada ausente", () => {
    const result = run("algoritmo a\nvar\n  x: inteiro\ninicio\n  leia(x)\nfim");
    expect(result.error?.classe).toBe("entrada");
  });

  it("não altera snapshots antigos", () => {
    const result = run(SOMA);
    const first = steps(result)[0] as TraceStep;
    const before = JSON.stringify(first.variaveis);
    expect(before).toContain('"valor":5');
    expect(steps(result)[10]?.variaveis).not.toEqual(first.variaveis);
  });

  it("acusa variável não declarada", () => {
    const result = run("algoritmo a\nvar\ninicio\n  x <- 1\nfim");
    expect(result.error?.classe).toBe("variavel");
  });

  it("acusa variável usada antes de receber valor", () => {
    const result = run("algoritmo a\nvar\n  x: inteiro\ninicio\n  escreva(x)\nfim");
    expect(result.error?.classe).toBe("variavel");
    expect(result.error?.mensagem).toContain("antes de receber valor");
  });

  it("acusa elemento de vetor sem valor", () => {
    const result = run("algoritmo a\nvar\n  v: vetor[2] de inteiro\ninicio\n  escreva(v[0])\nfim");
    expect(result.error?.classe).toBe("variavel");
  });

  it("acusa declaração duplicada", () => {
    const result = run("algoritmo a\nvar\n  x: inteiro\n  x: inteiro\ninicio\nfim");
    expect(result.error?.classe).toBe("variavel");
  });

  it("rejeita valor inicial em vetor", () => {
    const result = run("algoritmo a\nvar\n  v: vetor[2] de inteiro <- 5\ninicio\nfim");
    expect(result.error?.classe).toBe("tipo");
  });

  it("devolve erro de sintaxe com linha", () => {
    const result = run("algoritmo a\nvar\ninicio\n  escreva(1\nfim");
    expect(result.status).toBe("erro");
    expect(result.error?.classe).toBe("sintaxe");
    expect(result.error?.linha).toBeGreaterThan(0);
  });
});
