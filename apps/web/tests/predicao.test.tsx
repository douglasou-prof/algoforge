// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DESAFIOS_PREDICAO, desafioPredicaoPorId } from "../src/content/predicao";
import { parse } from "../src/lib/interpreter/parser";
import { tokenize } from "../src/lib/interpreter/tokenizer";
import { App } from "../src/ui/App";

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("catálogo de desafios de predição", () => {
  it("tem identificadores únicos", () => {
    const ids = DESAFIOS_PREDICAO.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const desafio of DESAFIOS_PREDICAO) {
    it(`${desafio.id}: programa válido, pelo menos 2 casos e 3 dicas`, () => {
      expect(() => parse(tokenize(desafio.programa))).not.toThrow();
      expect(desafio.casos.length).toBeGreaterThanOrEqual(2);
      expect(desafio.dicas.length).toBeGreaterThanOrEqual(3);
      expect(desafio.titulo.trim()).not.toBe("");
      expect(desafio.enunciado.trim().length).toBeGreaterThan(40);
      for (const caso of desafio.casos) {
        expect(Object.keys(caso.entrada).length).toBeGreaterThan(0);
      }
    });
  }

  it("encontra um desafio pelo id", () => {
    expect(desafioPredicaoPorId("para-fatorial")?.titulo).toBe("Fatorial com laço para");
    expect(desafioPredicaoPorId("nao-existe")).toBeUndefined();
  });
});

describe("tela com vários desafios de predição", () => {
  it("lista todos os desafios e marca o ativo", () => {
    render(<App />);
    const lista = screen.getByRole("navigation", { name: "Desafios de predição" });
    for (const desafio of DESAFIOS_PREDICAO) {
      expect(within(lista).getByRole("button", { name: new RegExp(desafio.titulo) })).toBeInTheDocument();
    }
    expect(within(lista).getByRole("button", { name: /Soma de 1 a N/ })).toHaveAttribute("aria-current", "true");
    expect(within(lista).getByText(`0 de ${DESAFIOS_PREDICAO.length} concluídos`)).toBeInTheDocument();
  });

  it("troca de desafio, confere previsões e guarda o resultado só daquele desafio", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    const lista = screen.getByRole("navigation", { name: "Desafios de predição" });
    await usuario.click(within(lista).getByRole("button", { name: /Fatorial com laço para/ }));

    expect(screen.getByRole("heading", { name: "Fatorial com laço para", level: 1 })).toBeInTheDocument();
    expect(within(lista).getByRole("button", { name: /Fatorial com laço para/ })).toHaveAttribute("aria-current", "true");
    const fatorial = desafioPredicaoPorId("para-fatorial");
    expect(fatorial).toBeDefined();

    for (const caso of fatorial!.casos) {
      await usuario.type(screen.getByLabelText(`Previsão para ${caso.descricao}`), caso.saidaEsperada);
    }
    await usuario.click(screen.getByRole("button", { name: "Conferir previsões e executar" }));
    expect(screen.getByRole("status")).toHaveTextContent("Todas as previsões bateram com a execução.");
    expect(within(lista).getByLabelText("concluído")).toBeInTheDocument();
    expect(within(lista).getByText(`1 de ${DESAFIOS_PREDICAO.length} concluídos`)).toBeInTheDocument();

    const salvo = JSON.parse(localStorage.getItem("algoforge:progresso:v1") ?? "{}");
    expect(salvo.previsao["para-fatorial"].concluido).toBe(true);
    expect(salvo.previsao["loop-soma-1"]).toBeUndefined();
  });

  it("volta a um desafio e recupera o rascunho e o resultado já conferido", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    const lista = screen.getByRole("navigation", { name: "Desafios de predição" });
    await usuario.click(within(lista).getByRole("button", { name: /Par ou ímpar/ }));
    await usuario.type(screen.getByLabelText("Previsão para Número 7"), "impar");
    await usuario.type(screen.getByLabelText("Previsão para Número 4"), "par");

    await usuario.click(within(lista).getByRole("button", { name: /Soma de 1 a N/ }));
    expect(screen.getByLabelText("Previsão para Caso do enunciado")).toHaveValue("");
    await usuario.click(within(lista).getByRole("button", { name: /Par ou ímpar/ }));
    expect(screen.getByLabelText("Previsão para Número 7")).toHaveValue("impar");
  });
});
