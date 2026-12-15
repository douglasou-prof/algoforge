// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  adicionar,
  adicionarDentro,
  criarBloco,
  criarVariavel,
  editar,
  gerarCodigo,
  mover,
  moverPasso,
  nomesUsados,
  remover,
  variaveisSugeridas,
  type Bloco,
} from "../src/lib/blocos";
import { MontadorBlocos } from "../src/ui/MontadorBlocos";
import { App } from "../src/ui/App";
import { run } from "../src/lib/interpreter";

function arvoreExemplo(): Bloco[] {
  let arvore: Bloco[] = [];
  for (const tipo of ["ler", "escrever", "se"] as const) arvore = adicionar(arvore, tipo).arvore;
  return arvore;
}

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("modelo de blocos", () => {
  it("gera programa com declarações, blocos e aninhamento", () => {
    let arvore: Bloco[] = [];
    const para = adicionar(arvore, "para");
    arvore = para.arvore;
    arvore = editar(arvore, para.id, { nome: "i", expr: "3" });
    arvore = adicionarDentro(arvore, para.id, "escrever").arvore;
    const escrever = arvore[0]!.filhos[0]!;
    arvore = editar(arvore, escrever.id, { texto: 'olá "' });
    const codigo = gerarCodigo(arvore, [criarVariavel("i", "inteiro")], "conta");
    expect(codigo).toBe(
      'algoritmo conta\nvar\n  i: inteiro\ninicio\n  para i de 1 ate 3 faca\n    escreva("olá \\"")\n  fimpara\nfim',
    );
  });

  it("gera se com senão e corpo vazio", () => {
    const se = adicionar([], "se");
    let arvore = editar(se.arvore, se.id, { expr: "n > 0" });
    arvore = adicionarDentro(arvore, se.id, "escrever", "filhos").arvore;
    arvore = adicionarDentro(arvore, se.id, "escrever", "senao").arvore;
    arvore = editar(arvore, arvore[0]!.senao[0]!.id, { texto: "negativo" });
    const codigo = gerarCodigo(arvore, [criarVariavel("n")]);
    expect(codigo).toContain('  se n > 0 entao\n    escreva("mensagem")\n    senao\n    escreva("negativo")\n  fimse');
  });

  it("move para cima, para baixo e entre listas, sem sair dos limites", () => {
    const base = arvoreExemplo();
    const [ler, escrever, se] = base;
    expect(ler && escrever && se).toBeTruthy();
    const subiu = moverPasso(base, escrever!.id, -1);
    expect(subiu.map((b) => b.tipo)).toEqual(["escrever", "ler", "se"]);
    // Já é o primeiro: não muda nada.
    expect(moverPasso(base, ler!.id, -1)).toBe(base);
    // Levar o "ler" para dentro do "se".
    const dentro = mover(base, ler!.id, se!.id);
    const se2 = dentro.find((b) => b.tipo === "se")!;
    expect(dentro.map((b) => b.tipo)).toEqual(["escrever", "se"]);
    expect(se2.filhos.map((b) => b.tipo)).toEqual(["ler"]);
    // Voltar para o fim da raiz.
    const fora = mover(dentro, ler!.id, null);
    expect(fora.map((b) => b.tipo)).toEqual(["escrever", "se", "ler"]);
  });

  it("não deixa mover um bloco para dentro de si mesmo", () => {
    const se = adicionar([], "se");
    const filho = adicionarDentro(se.arvore, se.id, "escrever").arvore;
    const resultado = mover(filho, se.id, filho[0]!.filhos[0]!.id);
    expect(resultado).toBe(filho);
  });

  it("remove e edita em qualquer nível", () => {
    const se = adicionar([], "se");
    const comFilho = adicionarDentro(se.arvore, se.id, "ler").arvore;
    const idFilho = comFilho[0]!.filhos[0]!.id;
    expect(remover(comFilho, idFilho)[0]!.filhos).toHaveLength(0);
    expect(editar(comFilho, idFilho, { nome: "total" })[0]!.filhos[0]!.nome).toBe("total");
  });

  it("sugere variáveis para os nomes usados e escapa texto", () => {
    const ler = adicionar([], "ler");
    const arvore = editar(ler.arvore, ler.id, { nome: "idade" });
    expect(nomesUsados(arvore)).toEqual(["idade"]);
    const variaveis = variaveisSugeridas(arvore, [criarVariavel("n")]);
    expect(variaveis.map((v) => v.nome)).toEqual(["n", "idade"]);
    expect(variaveisSugeridas(arvore, variaveis)).toHaveLength(2);
    expect(criarBloco("ler").tipo).toBe("ler");
  });
});

describe("montador na tela", () => {
  function abrir() {
    render(<MontadorBlocos onUsar={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
  }

  it("começa fechado e abre ao clicar", () => {
    render(<MontadorBlocos onUsar={() => undefined} />);
    expect(screen.queryByLabelText("Adicionar Ler")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    expect(screen.getByLabelText("Adicionar Ler")).toBeInTheDocument();
    expect(screen.getByLabelText("Código gerado pelos blocos")).toBeInTheDocument();
  });

  it("adiciona, reordena e remove blocos, com código atualizado", async () => {
    const usuario = userEvent.setup();
    abrir();
    await usuario.click(screen.getByLabelText("Adicionar Ler"));
    await usuario.click(screen.getByLabelText("Adicionar Escrever"));
    expect(screen.getByLabelText("Código gerado pelos blocos").textContent).toContain("  leia(n)\n  escreva(\"mensagem\")");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    await usuario.click(screen.getByLabelText("Mover Bloco 2: Escrever para cima"));
    expect(screen.getByLabelText("Código gerado pelos blocos").textContent).toContain("  escreva(\"mensagem\")\n  leia(n)");

    await usuario.click(screen.getByLabelText("Remover Bloco 1: Escrever"));
    expect(screen.getByLabelText("Código gerado pelos blocos").textContent).not.toContain("escreva");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("edita campos e aninha blocos dentro de um laço", async () => {
    const usuario = userEvent.setup();
    abrir();
    await usuario.click(screen.getByLabelText("Adicionar Para"));
    await usuario.clear(screen.getByLabelText("Bloco 1: Para, limite"));
    await usuario.type(screen.getByLabelText("Bloco 1: Para, limite"), "3");
    await usuario.type(screen.getByLabelText("Bloco 1: Para, contador"), "x", { initialSelectionStart: 0, initialSelectionEnd: 1 });
    await usuario.click(screen.getByLabelText("Declarar variáveis usadas nos blocos"));
    await usuario.selectOptions(
      screen.getByLabelText("Adicionar bloco dentro do bloco 1"),
      "escrever",
    );
    const texto = screen.getByLabelText("Código gerado pelos blocos").textContent ?? "";
    expect(texto).toContain("algoritmo meu_programa\nvar\n  n: inteiro\n  x: inteiro\ninicio");
    expect(texto).toContain("  para x de 1 ate 3 faca\n    escreva(\"mensagem\")\n  fimpara\nfim");
  });

  it("arrasta um bloco para dentro de outro", async () => {
    const usuario = userEvent.setup();
    abrir();
    await usuario.click(screen.getByLabelText("Adicionar Ler"));
    await usuario.click(screen.getByLabelText("Adicionar Enquanto"));
    const ler = screen.getByLabelText("Mover Bloco 1: Ler para baixo").closest("li") as HTMLElement;
    const enquanto = screen.getByLabelText("Mover Bloco 2: Enquanto para baixo").closest("li") as HTMLElement;
    const dados = { effectAllowed: "", setData() {}, getData: () => "" };
    fireEvent.dragStart(ler, { dataTransfer: dados });
    fireEvent.dragOver(enquanto, { dataTransfer: dados });
    fireEvent.drop(enquanto, { dataTransfer: dados });
    const texto = screen.getByLabelText("Código gerado pelos blocos").textContent ?? "";
    expect(texto).toContain("  enquanto n > 0 faca\n    leia(n)\n  fimenquanto");
  });

  it("guarda a montagem no navegador e a recupera", async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(<MontadorBlocos onUsar={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    await usuario.click(screen.getByLabelText("Adicionar Atribuir"));
    await usuario.clear(screen.getByLabelText("Bloco 1: Atribuir, expressão"));
    await usuario.type(screen.getByLabelText("Bloco 1: Atribuir, expressão"), "2 + 3");
    unmount();
    render(<MontadorBlocos onUsar={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    expect(screen.getByLabelText("Código gerado pelos blocos").textContent).toContain("n <- 2 + 3");
  });

  it("leva o código gerado para o editor do laboratório e executa sem erro", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    await usuario.click(screen.getByRole("button", { name: "Laboratório" }));
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    await usuario.click(screen.getByLabelText("Adicionar Ler"));
    await usuario.click(screen.getByLabelText("Adicionar Atribuir"));
    await usuario.clear(screen.getByLabelText("Bloco 2: Atribuir, expressão"));
    await usuario.type(screen.getByLabelText("Bloco 2: Atribuir, expressão"), "n * 2");
    await usuario.click(screen.getByRole("button", { name: "Usar no editor" }));
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    expect(campo.value).toBe("algoritmo meu_programa\nvar\n  n: inteiro\ninicio\n  leia(n)\n  n <- n * 2\nfim");
    await usuario.click(screen.getByRole("button", { name: "Executar" }));
    expect(screen.queryByText(/Erro de síntaxe/)).not.toBeInTheDocument();
    expect(run(campo.value, { inputs: { n: 4 } }).error).toBeUndefined();
  });
});
