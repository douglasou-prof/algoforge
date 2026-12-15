// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { adicionar, adicionarDentro, editar, type Bloco } from "../src/lib/blocos";
import { fluxograma } from "../src/lib/fluxograma";
import { FluxogramaBlocos } from "../src/ui/Fluxograma";
import { MontadorBlocos } from "../src/ui/MontadorBlocos";

function montar(sequencia: ("ler" | "escrever" | "atribuir" | "se" | "enquanto" | "para")[]): Bloco[] {
  let arvore: Bloco[] = [];
  for (const tipo of sequencia) arvore = adicionar(arvore, tipo).arvore;
  return arvore;
}

function pontosDoFluxo(): { x: number; y: number }[] {
  const desenho = fluxograma(montar(["ler", "se", "para"]));
  return desenho.setas.flatMap((seta) => seta.pontos);
}

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("fluxograma", () => {
  it("programa vazio só tem início e fim", () => {
    const desenho = fluxograma([]);
    expect(desenho.nos.map((no) => no.texto)).toEqual(["Início", "Fim"]);
    expect(desenho.molduras).toHaveLength(0);
    expect(desenho.setas).toHaveLength(0);
    expect(desenho.altura).toBeGreaterThan(100);
  });

  it("sequência simples liga cada bloco ao seguinte", () => {
    const desenho = fluxograma(montar(["ler", "atribuir", "escrever"]));
    expect(desenho.nos.map((no) => no.texto)).toEqual(["Início", "leia n", "n <- 0", 'escreva "mensagem"', "Fim"]);
    // Seta Início→ler, ler→atribuir, atribuir→escrever, escrever→Fim.
    expect(desenho.setas).toHaveLength(4);
    for (const seta of desenho.setas) expect(seta.pontos.length).toBeGreaterThanOrEqual(2);
  });

  it("decisão vira moldura com dois ramos rotulados e uma junção", () => {
    const desenho = fluxograma(montar(["se"]));
    const moldura = desenho.molduras[0]!;
    expect(moldura.tipo).toBe("se");
    expect(moldura.rotulo).toBe("se n > 0");
    expect(moldura.partes.map((parte) => parte.rotulo)).toEqual(["verdadeiro", "falso"]);
    const [p1, p2] = moldura.partes;
    expect(p1!.x + p1!.w).toBeLessThan(p2!.x);
    expect(p1!.w + p2!.w).toBeGreaterThan(0);
    expect(desenho.nos).toHaveLength(2);
  });

  it("laço vira moldura com retorno e saída falsa", () => {
    const arvore = montar(["para"]);
    const desenho = fluxograma(arvore);
    expect(desenho.molduras[0]!.tipo).toBe("laco");
    expect(desenho.molduras[0]!.rotulo).toBe("para n de 1 ate 10");
    expect(desenho.setas.some((seta) => seta.rotulo === "falso")).toBe(true);
    // Com corpo, aparece o retorno.
    const comCorpo = adicionarDentro(arvore, arvore[0]!.id, "atribuir").arvore;
    expect(fluxograma(comCorpo).setas.some((seta) => seta.rotulo === "repete")).toBe(true);
  });

  it("corpo do laço fica dentro da moldura e aninhamentos não se sobrepõem", () => {
    let arvore = montar(["enquanto"]);
    arvore = adicionarDentro(arvore, arvore[0]!.id, "se").arvore;
    arvore = adicionarDentro(arvore, arvore[0]!.filhos[0]!.id, "ler").arvore;
    const desenho = fluxograma(arvore);
    const molduraLaco = desenho.molduras.find((moldura) => moldura.tipo === "laco")!;
    const molduraSe = desenho.molduras.find((moldura) => moldura.tipo === "se")!;
    expect(molduraSe.x).toBeGreaterThan(molduraLaco.x);
    expect(molduraSe.x + molduraSe.w).toBeLessThanOrEqual(molduraLaco.x + molduraLaco.w + 0.5);
    expect(molduraSe.y).toBeGreaterThanOrEqual(molduraLaco.y);
    expect(molduraSe.y + molduraSe.h).toBeLessThanOrEqual(molduraLaco.y + molduraLaco.h);
    const ler = desenho.nos.find((no) => no.texto === "leia n")!;
    expect(ler.x).toBeGreaterThanOrEqual(molduraSe.x);
    expect(ler.x + ler.w).toBeLessThanOrEqual(molduraSe.x + molduraSe.w + 0.5);
    void editar;
  });

  it("todas as coordenadas ficam dentro do desenho", () => {
    const desenho = fluxograma(montar(["ler", "se", "enquanto", "para", "escrever"]));
    for (const ponto of pontosDoFluxo()) {
      expect(ponto.x).toBeGreaterThanOrEqual(0);
      expect(ponto.y).toBeGreaterThanOrEqual(0);
      expect(ponto.x).toBeLessThanOrEqual(desenho.largura);
      expect(ponto.y).toBeLessThanOrEqual(desenho.altura);
    }
    for (const no of desenho.nos) {
      expect(no.x + no.w).toBeLessThanOrEqual(desenho.largura);
      expect(no.y + no.h).toBeLessThanOrEqual(desenho.altura);
    }
  });
});

describe("fluxograma na tela", () => {
  it("desenha início, blocos e fim, e o título acessível acompanha os blocos", async () => {
    const usuario = userEvent.setup();
    render(<MontadorBlocos onUsar={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    expect(screen.getByRole("img", { name: "Fluxograma sem blocos" })).toBeInTheDocument();
    await usuario.click(screen.getByLabelText("Adicionar Ler"));
    await usuario.click(screen.getByLabelText(/^Adicionar Se/));
    const svg = screen.getByRole("img", { name: "Fluxograma com 1 bloco" });
    expect(svg.querySelectorAll(".fluxo__no--acao")).toHaveLength(1);
    expect(svg.querySelectorAll(".fluxo__no--terminal")).toHaveLength(2);
    expect(svg.textContent).toContain("leia n");
  });

  it("o desenho muda quando o bloco é editado", async () => {
    const usuario = userEvent.setup();
    render(<MontadorBlocos onUsar={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir montador" }));
    await usuario.click(screen.getByLabelText("Adicionar Ler"));
    const campo = screen.getByLabelText("Bloco 1: Ler, variável");
    await usuario.clear(campo);
    await usuario.type(campo, "idade");
    expect(screen.getByRole("img").textContent).toContain("leia idade");
  });

  it("desenha um fluxograma de exemplo isolado", () => {
    const arvore = montar(["ler", "se", "para"]);
    render(<FluxogramaBlocos blocos={arvore} />);
    expect(screen.getByRole("img", { name: "Fluxograma com 1 bloco" })).toBeInTheDocument();
    expect(document.querySelectorAll(".fluxo__svg path").length).toBeGreaterThan(4);
  });
});
