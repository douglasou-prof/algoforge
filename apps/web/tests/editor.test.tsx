// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { destacar, destacarLinhas } from "../src/lib/highlight";
import { EditorCodigo, type EditorCodigoRef } from "../src/ui/EditorCodigo";
import { BLOCOS, PaletaBlocos } from "../src/ui/PaletaBlocos";
import { App } from "../src/ui/App";
import { CodeView } from "../src/ui/CodeView";

afterEach(() => cleanup());

function classesDe(trechos: ReturnType<typeof destacar>, classe: string): string[] {
  return trechos.filter((trecho) => trecho.classe === classe).map((trecho) => trecho.texto);
}

describe("destaque de sintaxe", () => {
  it("reconhece palavras-chave, tipos, números, texto e operadores", () => {
    const trechos = destacar('se nota >= 7 entao escreva "Aprovado", "\\n" fimse');
    expect(classesDe(trechos, "palavra-chave")).toEqual(["se", "entao", "escreva", "fimse"]);
    expect(classesDe(trechos, "operador")).toEqual([">="]);
    expect(classesDe(trechos, "numero")).toEqual(["7"]);
    expect(classesDe(trechos, "texto")).toEqual(['"Aprovado"', '"\\n"']);
    expect(classesDe(trechos, "pontuacao")).toEqual([","]);
  });

  it("reconhece tipos e operadores lógicos sem depender de maiúsculas", () => {
    const trechos = destacar("var x: inteiro total: real ok: logico inicio enquanto nao falso e verdadeiro faca");
    expect(classesDe(trechos, "tipo")).toEqual(["inteiro", "real", "logico"]);
    expect(classesDe(trechos, "logico")).toEqual(["nao", "falso", "e", "verdadeiro"]);
    expect(classesDe(trechos, "palavra-chave")).toContain("enquanto");
  });

  it("não confunde nomes com palavras-chave", () => {
    const trechos = destacar("segundos semifinal inicio2 inicio");
    expect(trechos.filter((trecho) => trecho.classe === "nome").map((t) => t.texto)).toEqual([
      "segundos",
      "semifinal",
      "inicio2",
    ]);
    expect(trechos[trechos.length - 1]).toEqual({ texto: "inicio", classe: "palavra-chave" });
  });

  it("pinta comentários até o fim da linha e ignora // dentro de texto", () => {
    const trechos = destacar('x <- "http://a" // soma\nsoma <- x + 1');
    expect(classesDe(trechos, "comentario")).toEqual(["// soma"]);
    expect(classesDe(trechos, "texto")).toEqual(['"http://a"']);
  });

  it("nunca lança erro com texto ou comentário sem fechar", () => {
    const trechos = destacar('escreva "sem fim\ny <- 2.5');
    expect(classesDe(trechos, "texto")).toEqual(['"sem fim']);
    expect(classesDe(trechos, "numero")).toEqual(["2.5"]);
  });

  it("mantém o texto original ao juntar os trechos", () => {
    const codigo = 'algoritmo m inicio // nota\n  leia nota\n  se nota >= 6 entao escreva "ok", nota fimse\nfim\n';
    expect(destacar(codigo).map((t) => t.texto).join("")).toBe(codigo);
    const linhas = destacarLinhas(codigo);
    expect(linhas).toHaveLength(5);
    expect(linhas.map((l) => l.map((t) => t.texto).join("")).join("\n")).toBe(codigo);
  });
});

function EditorDeTeste({ inicial = "" }: { inicial?: string }) {
  const [valor, setValor] = useState(inicial);
  return <EditorCodigo id="teste" rotulo="Programa" valor={valor} onChange={setValor} />;
}

describe("editor de código", () => {
  it("mostra o código destacado atrás do campo editável", () => {
    render(<EditorDeTeste inicial="se x > 0 entao escreva x fimse" />);
    const campo = screen.getByLabelText("Programa");
    expect(campo.tagName).toBe("TEXTAREA");
    const destaque = document.querySelector(".editor__camada");
    expect(destaque).toHaveAttribute("aria-hidden", "true");
    expect(within(destaque as HTMLElement).getByText("se")).toHaveClass("tok--palavra-chave");
    expect(within(destaque as HTMLElement).getByText(">")).toHaveClass("tok--operador");
    expect(screen.getByText(/1 linha/)).toBeInTheDocument();
  });

  it("atualiza o destaque a cada digitação", async () => {
    const usuario = userEvent.setup();
    render(<EditorDeTeste />);
    const campo = screen.getByLabelText("Programa");
    await usuario.type(campo, "var total: inteiro");
    expect(campo).toHaveValue("var total: inteiro");
    const destaque = document.querySelector(".editor__camada") as HTMLElement;
    expect(within(destaque).getByText("var")).toHaveClass("tok--palavra-chave");
    expect(within(destaque).getByText("inteiro")).toHaveClass("tok--tipo");
    expect(screen.getByText(/1 linha/)).toBeInTheDocument();
  });

  it("indenta com Tab e deixa Shift+Tab sair do campo", async () => {
    render(<EditorDeTeste inicial="x <- 1" />);
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    campo.focus();
    campo.setSelectionRange(0, 0);
    expect(fireEvent.keyDown(campo, { key: "Tab" })).toBe(false);
    await new Promise((resolver) => requestAnimationFrame(resolver));
    expect(campo).toHaveValue("  x <- 1");
    expect(campo.selectionStart).toBe(2);

    // Shift+Tab não é bloqueado pelo editor (o navegador segue para o campo anterior).
    expect(fireEvent.keyDown(campo, { key: "Tab", shiftKey: true })).toBe(true);
    expect(campo).toHaveValue("  x <- 1");
  });

  it("Enter copia a indentação da linha atual", async () => {
    render(<EditorDeTeste inicial={"inicio\n    escreva(1)"} />);
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    campo.focus();
    const posicao = campo.value.length;
    campo.setSelectionRange(posicao, posicao);
    expect(fireEvent.keyDown(campo, { key: "Enter" })).toBe(false);
    await new Promise((resolver) => requestAnimationFrame(resolver));
    expect(campo.value).toBe("inicio\n    escreva(1)\n    ");
    expect(campo.selectionStart).toBe(campo.value.length);
  });

  it("conta as linhas e liga a ajuda ao campo", () => {
    render(
      <div>
        <EditorDeTeste inicial={"a\nb\nc"} />
      </div>,
    );
    const campo = screen.getByLabelText("Programa");
    expect(screen.getByText(/3 linhas/)).toBeInTheDocument();
    expect(campo.getAttribute("aria-describedby")).toBe("teste-contador");
  });

  it("copia a rolagem do campo para a camada destacada", () => {
    render(<EditorDeTeste inicial={"a\nb"} />);
    const campo = screen.getByLabelText("Programa");
    Object.defineProperty(campo, "scrollTop", { value: 42, configurable: true });
    fireEvent.scroll(campo);
    expect((document.querySelector(".editor__camada") as HTMLElement).scrollTop).toBe(42);
  });
});

describe("visualização de código somente leitura", () => {
  it("destaca as palavras-chave e mantém o botão de escolher linha", () => {
    const aoSelecionar = vi.fn();
    render(
      <CodeView
        codigo={"inicio\n  se n < 0 entao\nfim"}
        linhaAtual={2}
        onSelecionarLinha={aoSelecionar}
        titulo="Programa"
      />,
    );
    const destaque = document.querySelector(".codeview pre") as HTMLElement;
    expect(within(destaque).getByText("se")).toHaveClass("tok--palavra-chave");
    expect(within(destaque).getAllByText("entao")[0]).toHaveClass("tok--palavra-chave");
    fireEvent.click(screen.getByRole("button", { name: /Linha 2/ }));
    expect(aoSelecionar).toHaveBeenCalledWith(2);
  });
});

function LabComBlocos({ inicial }: { inicial: string }) {
  const [valor, setValor] = useState(inicial);
  const ref = useRef<EditorCodigoRef>(null);
  return (
    <EditorCodigo
      id="teste"
      rotulo="Programa"
      valor={valor}
      onChange={setValor}
      ref={ref}
      apoio={<PaletaBlocos onInserir={(texto) => ref.current?.inserir(texto)} />}
    />
  );
}

async function achar(vale: string, esperado: string) {
  const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
  for (let tentativa = 0; tentativa < 20 && !vale.includes(esperado); tentativa += 1) {
    await new Promise((resolver) => setTimeout(resolver, 5));
  }
  return campo;
}

describe("montagem por blocos", () => {
  it("lista os blocos com o rótulo e a primeira linha do modelo", () => {
    render(<PaletaBlocos onInserir={() => undefined} />);
    expect(BLOCOS.map((bloco) => bloco.rotulo)).toEqual(["Variável", "Ler", "Escrever", "Se / senão", "Enquanto", "Para"]);
    const botao = screen.getByRole("button", { name: "Para: Repete um número conhecido de vezes" });
    expect(botao).toBeInTheDocument();
  });

  it("insere o bloco na linha do cursor com a mesma indentação e seleciona o nome", async () => {
    const aoInserir = vi.fn();
    render(<LabComBlocos inicial={"inicio\n    escreva(1)\nfim"} />);
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    const posicao = campo.value.indexOf("escreva(1)") + "escreva(1)".length;
    campo.focus();
    campo.setSelectionRange(posicao, posicao);

    fireEvent.click(screen.getByRole("button", { name: /^Ler/ }));
    const esperado = "inicio\n    escreva(1)\n    leia(nome)\nfim";
    const atual = await achar(campo.value, "leia(nome)");
    expect(atual.value).toBe(esperado);
    await new Promise((resolver) => requestAnimationFrame(resolver));
    expect(campo.value.slice(campo.selectionStart, campo.selectionEnd)).toBe("nome");
    expect(aoInserir).not.toHaveBeenCalled();
  });

  it("substitui a seleção e usa o tipo escolhido na variável", async () => {
    render(<LabComBlocos inicial={"inicio\n  AAA\nfim"} />);
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    const inicio = campo.value.indexOf("AAA");
    campo.focus();
    campo.setSelectionRange(inicio, inicio + 3);
    fireEvent.change(screen.getByLabelText("Tipo da variável nova"), { target: { value: "real" } });
    fireEvent.click(screen.getByRole("button", { name: /^Variável/ }));
    const atual = await achar(campo.value, "real");
    expect(atual.value).toBe("inicio\n  var\n    nome: real\nfim");
    expect(atual.value).not.toContain("AAA");
  });

  it("oculta e mostra os blocos", () => {
    render(<PaletaBlocos onInserir={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Ocultar blocos" }));
    expect(screen.queryByRole("button", { name: /^Ler/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar blocos" }));
    expect(screen.getByRole("button", { name: /^Ler/ })).toBeInTheDocument();
  });
});

describe("laboratório com editor e blocos", () => {
  beforeEach(() => localStorage.clear());
  it("monta um programa só com blocos e executa sem erro", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    await usuario.click(screen.getByRole("button", { name: "Laboratório" }));
    const campo = screen.getByLabelText("Programa") as HTMLTextAreaElement;
    await usuario.clear(campo);
    await usuario.type(campo, "algoritmo teste\nvar\n  n: inteiro\ninicio\n");
    fireEvent.click(screen.getByRole("button", { name: /^Ler/ }));
    await achar(campo.value, "leia(nome)");
    await new Promise((resolver) => requestAnimationFrame(resolver));
    // O nome fica selecionado para ser trocado; aqui a troca é feita pelo valor do campo.
    expect(campo.value.slice(campo.selectionStart, campo.selectionEnd)).toBe("nome");
    fireEvent.change(campo, { target: { value: campo.value.replace("leia(nome)", "leia(n)") } });
    fireEvent.click(screen.getByRole("button", { name: /^Para/ }));
    await achar(campo.value, "fimpara");
    await new Promise((resolver) => requestAnimationFrame(resolver));
    await usuario.type(campo, "fim");
    expect(campo.value).toBe(
      "algoritmo teste\nvar\n  n: inteiro\ninicio\nleia(n)\npara i de 1 ate 10 faca\n  escreva(i)\nfimpara\nfim",
    );
    expect(document.querySelector(".editor__camada")?.textContent).toContain("fimpara");
    await usuario.click(screen.getByRole("button", { name: "Executar" }));
    expect(screen.queryByText(/Erro de sintaxe/)).not.toBeInTheDocument();
  });
});
