// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/ui/App";
import { Desafio } from "../src/ui/Desafio";

afterEach(() => cleanup());

async function preverEConferir(valores: { caso: string; valor: string }[]) {
  const usuario = userEvent.setup();
  for (const { caso, valor } of valores) {
    await usuario.type(screen.getByLabelText(`Previsão para ${caso}`), valor);
  }
  await usuario.click(screen.getByRole("button", { name: "Conferir previsões e executar" }));
  return usuario;
}

describe("tela de desafio", () => {
  it("compara as previsões com a saída real", async () => {
    render(<Desafio />);
    await preverEConferir([
      { caso: "Caso do enunciado", valor: "15" },
      { caso: "N igual a 1", valor: "1" },
      { caso: "Caso-limite com N igual a zero", valor: "7" },
    ]);

    expect(screen.getByRole("status")).toHaveTextContent("Você acertou 2 de 3 previsões");
    const linhas = screen.getAllByRole("row").map((linha) => linha.textContent ?? "");
    const casoBase = linhas.find((texto) => texto.includes("Caso do enunciado")) ?? "";
    expect(casoBase).toContain("15");
    expect(casoBase).toContain("✓");
    const casoLimite = linhas.find((texto) => texto.includes("Caso-limite")) ?? "";
    expect(casoLimite).toContain("✗");
    expect(casoLimite).toContain("0");
  });

  it("avança o passo a passo até a saída final", async () => {
    render(<Desafio />);
    const usuario = await preverEConferir([{ caso: "Caso do enunciado", valor: "15" }]);

    expect(screen.getByText(/passo 1 de \d+/)).toBeInTheDocument();
    const player = screen.getByRole("region", { name: "Execução passo a passo" });
    const tabela = within(player).getByRole("table");
    const linhaN = within(tabela).getByRole("rowheader", { name: "n" }).closest("tr");
    expect(linhaN).toHaveTextContent("5");

    await usuario.click(within(player).getByRole("button", { name: "Fim" }));
    expect(within(player).getByText("Execução concluída sem erros.")).toBeInTheDocument();
    expect(within(within(player).getByRole("list")).getByRole("listitem")).toHaveTextContent("15");
  });

  it("revela as dicas uma por vez", async () => {
    render(<Desafio />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Preciso de uma dica" }));
    expect(screen.getByText(/Dica 1/)).toBeInTheDocument();
    expect(screen.queryByText(/Dica 2/)).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Próxima dica" }));
    expect(screen.getByText(/Dica 2/)).toBeInTheDocument();
  });
});

describe("aplicativo", () => {
  it("mostra erro de variável não inicializada no laboratório", async () => {
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Laboratório" }));

    const editor = screen.getByLabelText("Programa");
    fireEvent.change(editor, {
      target: {
        value: [
        "algoritmo bug",
        "var",
        "  n: inteiro",
        "  soma: inteiro",
        "inicio",
        "  leia(n)",
        "  soma <- soma + n",
        "  escreva(soma)",
        "fim",
        ].join("\n"),
      },
    });
    await usuario.click(screen.getByRole("button", { name: "Executar" }));

    expect(screen.getByRole("alert")).toHaveTextContent("usada antes de receber valor");
    expect(screen.getByRole("alert")).toHaveTextContent("linha 7");
  });
});
