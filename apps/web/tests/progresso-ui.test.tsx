// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BUGS } from "../src/content/bugs";
import { DESAFIOS_PREDICAO } from "../src/content/predicao";
import { App } from "../src/ui/App";

const TOTAL_ATIVIDADES = DESAFIOS_PREDICAO.length + BUGS.length;

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

async function concluirPrevisao(usuario: ReturnType<typeof userEvent.setup>) {
  const casos: [string, string][] = [
    ["Caso do enunciado", "15"],
    ["N igual a 1", "1"],
    ["Caso-limite com N igual a zero", "0"],
  ];
  for (const [caso, valor] of casos) {
    await usuario.type(screen.getByLabelText(`Previsão para ${caso}`), valor);
  }
  await usuario.click(screen.getByRole("button", { name: "Conferir previsões e executar" }));
}

async function concluirBug1(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(screen.getByRole("button", { name: "Caça aos bugs" }));
  await usuario.click(screen.getByRole("button", { name: "Linha 10: soma <- soma + i" }));
  await usuario.click(
    screen.getByLabelText("A variável acumuladora é usada antes de receber um valor inicial."),
  );
  await usuario.click(screen.getByRole("button", { name: "Conferir diagnóstico" }));
  fireEvent.change(screen.getByLabelText("Programa corrigido"), {
    target: { value: BUGS[0].correcao },
  });
  await usuario.click(screen.getByRole("button", { name: "Testar correção" }));
}

describe("persistência do progresso", () => {
  it("registra a previsão concluída e mostra na tela de progresso", async () => {
    render(<App />);
    const usuario = userEvent.setup();
    await concluirPrevisao(usuario);

    await usuario.click(screen.getByRole("button", { name: "Meu progresso" }));

    expect(screen.getByRole("progressbar", { name: "Atividades concluídas" })).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    expect(screen.getByText(new RegExp(`1 de ${TOTAL_ATIVIDADES} atividades concluídas`))).toBeInTheDocument();
    expect(screen.getByText(/Melhor resultado: 3 de 3/)).toBeInTheDocument();
  });

  it("mantém o progresso depois de recarregar a página", async () => {
    const primeira = render(<App />);
    const usuario = userEvent.setup();
    await concluirPrevisao(usuario);
    primeira.unmount();

    render(<App />);
    const segundoUsuario = userEvent.setup();
    await segundoUsuario.click(screen.getByRole("button", { name: "Meu progresso" }));

    expect(screen.getByText(new RegExp(`1 de ${TOTAL_ATIVIDADES} atividades concluídas`))).toBeInTheDocument();
    expect(screen.getByText(/Melhor resultado: 3 de 3/)).toBeInTheDocument();
  });

  it("registra a correção aprovada de um bug", async () => {
    render(<App />);
    const usuario = userEvent.setup();
    await concluirBug1(usuario);

    await usuario.click(screen.getByRole("button", { name: "Meu progresso" }));

    expect(screen.getByText(new RegExp(`1 de ${TOTAL_ATIVIDADES} atividades concluídas`))).toBeInTheDocument();
    expect(screen.getAllByText("resolvido").length).toBeGreaterThan(0);
  });

  it("guarda apelido e turma entre as sessões", async () => {
    const primeira = render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Meu progresso" }));
    await usuario.type(screen.getByLabelText("Apelido"), "ana");
    await usuario.type(screen.getByLabelText("Código da turma"), "info1a");
    primeira.unmount();

    render(<App />);
    const segundoUsuario = userEvent.setup();
    await segundoUsuario.click(screen.getByRole("button", { name: "Meu progresso" }));

    expect(screen.getByLabelText("Apelido")).toHaveValue("ana");
    expect(screen.getByLabelText("Código da turma")).toHaveValue("INFO1A");
    expect(screen.getByRole("button", { name: "Exportar ficha" })).toBeEnabled();
  });

  it("limpa o progresso depois da confirmação", async () => {
    render(<App />);
    const usuario = userEvent.setup();
    await concluirPrevisao(usuario);
    await usuario.click(screen.getByRole("button", { name: "Meu progresso" }));
    await usuario.click(screen.getByRole("button", { name: "Limpar progresso" }));
    await usuario.click(screen.getByRole("button", { name: "Sim, apagar" }));

    expect(screen.getByText(new RegExp(`0 de ${TOTAL_ATIVIDADES} atividades concluídas`))).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Atividades concluídas" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
  });
});
