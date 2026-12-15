// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BUGS } from "../src/content/bugs";
import { App } from "../src/ui/App";

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

async function abrirCacador() {
  const usuario = userEvent.setup();
  render(<App />);
  await usuario.click(screen.getByRole("button", { name: "Caça aos bugs" }));
  return usuario;
}

describe("modo caça aos bugs", () => {
  it("executa o programa quebrado e mostra o erro na linha do defeito", async () => {
    const usuario = await abrirCacador();
    expect(
      screen.getByRole("heading", { name: "Encontre o defeito antes de corrigir" }),
    ).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Executar como está" }));

    const player = screen.getByRole("region", { name: "Execução passo a passo" });
    await usuario.click(within(player).getByRole("button", { name: "Fim" }));
    expect(player).toHaveTextContent("Linha 10");
    expect(player).toHaveTextContent("usada antes de receber valor");
  });

  it("libera a correção só depois do diagnóstico certo e valida por testes", async () => {
    const usuario = await abrirCacador();

    expect(screen.queryByLabelText("Programa corrigido")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Linha 10: soma <- soma + i" }));
    await usuario.click(
      screen.getByLabelText("A variável acumuladora é usada antes de receber um valor inicial."),
    );
    await usuario.click(screen.getByRole("button", { name: "Conferir diagnóstico" }));

    expect(screen.getByRole("status")).toHaveTextContent("Diagnóstico correto");

    const editor = screen.getByLabelText("Programa corrigido");
    fireEvent.change(editor, { target: { value: BUGS[0].correcao } });
    await usuario.click(screen.getByRole("button", { name: "Testar correção" }));

    expect(
      screen.getByText("Correção aprovada: os 3 casos passaram."),
    ).toBeInTheDocument();
    const linhas = screen.getAllByRole("row").map((linha) => linha.textContent ?? "");
    expect(
      linhas.some((texto) => texto.includes("Caso do enunciado") && texto.includes("✓")),
    ).toBe(true);
  });

  it("aponta a linha errada e mantém a correção bloqueada", async () => {
    const usuario = await abrirCacador();

    await usuario.click(screen.getByRole("button", { name: "Linha 9: enquanto i <= n faca" }));
    await usuario.click(
      screen.getByLabelText("A variável acumuladora é usada antes de receber um valor inicial."),
    );
    await usuario.click(screen.getByRole("button", { name: "Conferir diagnóstico" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "A linha 9 não é a que provoca o defeito",
    );
    expect(screen.queryByLabelText("Programa corrigido")).not.toBeInTheDocument();
  });

  it("troca de bug pelo seletor e reinicia o estado", async () => {
    const usuario = await abrirCacador();
    await usuario.click(screen.getByRole("button", { name: "Linha 10: soma <- soma + i" }));

    await usuario.click(screen.getByRole("tab", { name: /^Bug 2:/ }));

    expect(
      screen.getByRole("heading", { name: "O laço que olha para o lado errado" }),
    ).toBeInTheDocument();
    expect(screen.getByText("nenhuma linha marcada")).toBeInTheDocument();
    expect(screen.queryByLabelText("Programa corrigido")).not.toBeInTheDocument();
  });
});
