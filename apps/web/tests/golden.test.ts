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
