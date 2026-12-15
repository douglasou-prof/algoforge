import { describe, expect, it } from "vitest";
import { run } from "../src/lib/interpreter";
import { SOMA, VETOR } from "./fixtures";
import somaGolden from "./golden/soma.json";
import vetorGolden from "./golden/vetor.json";

describe("traces dourados", () => {
  it("reproduz o trace da soma de 1 a 5", () => {
    expect(run(SOMA)).toEqual(somaGolden);
  });

  it("reproduz o trace do maior elemento do vetor", () => {
    expect(run(VETOR)).toEqual(vetorGolden);
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DESAFIOS_PREDICAO } from "../src/content/predicao";
import { normalizarSaida } from "../src/lib/trace";

const PASTA = join(__dirname, "golden", "predicao");

describe("traces dourados dos desafios de predição", () => {
  const arquivos = readdirSync(PASTA).filter((nome) => nome.endsWith(".json"));

  it("tem pelo menos 20 traces dourados no catálogo", () => {
    const total = 2 + DESAFIOS_PREDICAO.reduce((soma, desafio) => soma + desafio.casos.length, 0);
    expect(total).toBeGreaterThanOrEqual(20);
    expect(DESAFIOS_PREDICAO.length).toBeGreaterThanOrEqual(10);
  });

  it("cada desafio tem um arquivo dourado", () => {
    const esperados = DESAFIOS_PREDICAO.filter((d) => d.id !== "loop-soma-1").map((d) => `${d.id}.json`);
    expect(arquivos.sort()).toEqual(esperados.sort());
  });

  for (const desafio of DESAFIOS_PREDICAO) {
    if (desafio.id === "loop-soma-1") continue;
    const dourado = JSON.parse(readFileSync(join(PASTA, `${desafio.id}.json`), "utf8")) as {
      programa: string;
      casos: Record<string, ReturnType<typeof run>>;
    };

    it(`${desafio.id}: programa e casos coincidem com o conteúdo`, () => {
      expect(dourado.programa).toBe(desafio.programa);
      expect(Object.keys(dourado.casos).sort()).toEqual(desafio.casos.map((c) => c.id).sort());
    });

    for (const caso of desafio.casos) {
      it(`${desafio.id} / ${caso.id}: reproduz o trace dourado e a saída esperada`, () => {
        const atual = run(desafio.programa, { inputs: caso.entrada });
        expect(atual).toEqual(dourado.casos[caso.id]);
        expect(atual.status).toBe("ok");
        expect(normalizarSaida(atual.output.join(" "))).toBe(normalizarSaida(caso.saidaEsperada));
      });
    }
  }
});
