import { describe, expect, it } from "vitest";
import { BUGS } from "../src/content/bugs";
import { run } from "../src/lib/interpreter";
import { normalizarSaida } from "../src/lib/trace";

function saida(resultado: ReturnType<typeof run>): string {
  return normalizarSaida(resultado.output.join(" "));
}

describe("conteúdo dos desafios de caça aos bugs", () => {
  for (const bug of BUGS) {
    it(`${bug.id}: linha marcada e correção coerentes`, () => {
      const linhas = bug.programa.replace(/\n$/, "").split("\n");
      expect(linhas[bug.linhaSuspeita - 1]?.trim()).toBe(bug.trechoSuspeito);

      for (const caso of bug.casos) {
        const corrigido = run(bug.correcao, { inputs: caso.entrada });
        expect(corrigido.status, `${bug.id} / ${caso.id}`).toBe("ok");
        expect(saida(corrigido), `${bug.id} / ${caso.id}`).toBe(
          normalizarSaida(caso.saidaEsperada),
        );
      }

      const revelador = bug.casos.find((caso) => caso.id === bug.casoRevelador);
      expect(revelador, `${bug.id} sem caso revelador`).toBeDefined();
      if (!revelador) return;
      const quebrado = run(bug.programa, {
        inputs: revelador.entrada,
        stepLimit: bug.limiteInvestigacao ?? 500,
      });
      const acertou =
        quebrado.status === "ok" &&
        saida(quebrado) === normalizarSaida(revelador.saidaEsperada);
      expect(acertou, `${bug.id} não revela o defeito no caso ${revelador.id}`).toBe(false);
    });
  }
});
