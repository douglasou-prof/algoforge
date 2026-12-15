// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  gerarFicha,
  progressoInicial,
  registroPrevisaoInicial,
} from "../src/lib/progresso";
import { App } from "../src/ui/App";

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

async function abrirPainel() {
  const usuario = userEvent.setup();
  render(<App />);
  await usuario.click(screen.getByRole("button", { name: "Professor" }));
  return usuario;
}

describe("painel do professor", () => {
  it("agrega as fichas de exemplo e filtra por turma", async () => {
    const usuario = await abrirPainel();

    await usuario.click(screen.getByRole("button", { name: "Carregar fichas de exemplo" }));

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Bruno")).toBeInTheDocument();
    expect(screen.getByText("Carla")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(4);

    await usuario.type(screen.getByLabelText("Filtrar por turma"), "INFO1A");

    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.queryByText("Carla")).not.toBeInTheDocument();
  });

  it("importa uma ficha exportada pelo estudante", async () => {
    const usuario = await abrirPainel();

    const progresso = progressoInicial();
    progresso.identidade = { apelido: "Davi", turma: "INFO1B" };
    progresso.previsao["loop-soma-1"] = {
      ...registroPrevisaoInicial(3),
      tentativas: 1,
      acertos: 2,
    };
    const arquivo = new File([JSON.stringify(gerarFicha(progresso))], "davi.json", {
      type: "application/json",
    });

    await usuario.upload(screen.getByLabelText("Importar fichas (JSON)"), arquivo);

    expect(await screen.findByText("Davi")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 ficha importada.");
  });

  it("recusa um arquivo que não é ficha", async () => {
    const usuario = await abrirPainel();

    const arquivo = new File(["{}"], "vazio.json", { type: "application/json" });
    await usuario.upload(screen.getByLabelText("Importar fichas (JSON)"), arquivo);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "O arquivo não é uma ficha válida do AlgoForge.",
    );
  });

  it("mantém as fichas importadas ao trocar de aba", async () => {
    const usuario = await abrirPainel();
    await usuario.click(screen.getByRole("button", { name: "Carregar fichas de exemplo" }));
    await usuario.click(screen.getByRole("button", { name: "Desafio" }));
    await usuario.click(screen.getByRole("button", { name: "Professor" }));

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });
});
