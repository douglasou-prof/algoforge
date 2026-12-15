import { DESAFIOS_PREDICAO } from "../src/content/predicao";
import { describe, expect, it } from "vitest";
import { BUGS } from "../src/content/bugs";
import {
  CHAVE_PROGRESSO,
  agregarTurma,
  carregarFichas,
  carregarProgresso,
  fichasExemplo,
  gerarCsv,
  gerarFicha,
  mesclarFichas,
  normalizarProgresso,
  parseFicha,
  progressoInicial,
  registroBugInicial,
  registroPrevisaoInicial,
  resumo,
  salvarFichas,
  salvarProgresso,
} from "../src/lib/progresso";

function armazenamentoMemoria(): Storage {
  const dados = new Map<string, string>();
  return {
    get length() {
      return dados.size;
    },
    clear: () => dados.clear(),
    getItem: (chave: string) => dados.get(chave) ?? null,
    key: (indice: number) => [...dados.keys()][indice] ?? null,
    removeItem: (chave: string) => {
      dados.delete(chave);
    },
    setItem: (chave: string, valor: string) => {
      dados.set(chave, valor);
    },
  };
}

const BUGS_RESUMO = BUGS.map((bug) => ({ id: bug.id, titulo: bug.titulo }));

describe("progresso local", () => {
  it("normaliza dados inválidos para o progresso inicial", () => {
    expect(normalizarProgresso(null)).toEqual(progressoInicial());
    expect(normalizarProgresso("quebrado")).toEqual(progressoInicial());
    const parcial = normalizarProgresso({
      identidade: { apelido: "Ana", turma: "info1a" },
      previsao: { x: { tentativas: 2, acertos: 9, total: 3, dicas: -1 } },
      bugs: { y: { diagnosticos: 1, concluido: true } },
    });
    expect(parcial.identidade).toEqual({ apelido: "Ana", turma: "INFO1A" });
    expect(parcial.previsao.x?.acertos).toBe(3);
    expect(parcial.previsao.x?.dicas).toBe(0);
    expect(parcial.bugs.y).toEqual({
      diagnosticos: 1,
      tentativasCorrecao: 0,
      concluido: true,
      dicas: 0,
      atualizadoEm: null,
    });
  });

  it("salva e carrega o progresso do armazenamento", () => {
    const armazenamento = armazenamentoMemoria();
    expect(carregarProgresso(armazenamento)).toEqual(progressoInicial());

    const progresso = progressoInicial();
    progresso.identidade = { apelido: "Ana", turma: "INFO1A" };
    progresso.previsao["loop-soma-1"] = {
      ...registroPrevisaoInicial(3),
      tentativas: 1,
      acertos: 3,
      concluido: true,
    };
    salvarProgresso(progresso, armazenamento);

    expect(armazenamento.getItem(CHAVE_PROGRESSO)).not.toBeNull();
    expect(carregarProgresso(armazenamento)).toEqual(progresso);
  });

  it("resume as atividades concluídas e as dicas", () => {
    const progresso = progressoInicial();
    progresso.previsao["loop-soma-1"] = {
      ...registroPrevisaoInicial(3),
      concluido: true,
      dicas: 1,
    };
    progresso.bugs["condicao-invertida"] = { ...registroBugInicial(), concluido: true, dicas: 2 };

    progresso.previsao["para-fatorial"] = {
      ...registroPrevisaoInicial(3),
      concluido: true,
      dicas: 0,
    };

    const r = resumo(progresso, BUGS.length, DESAFIOS_PREDICAO);
    expect(r.concluidas).toBe(3);
    expect(r.total).toBe(DESAFIOS_PREDICAO.length + BUGS.length);
    expect(DESAFIOS_PREDICAO.length).toBeGreaterThanOrEqual(10);
    expect(BUGS.length).toBeGreaterThanOrEqual(8);
    expect(r.bugsResolvidos).toBe(1);
    expect(r.dicas).toBe(3);
  });

  it("exporta e valida fichas", () => {
    const progresso = progressoInicial();
    progresso.identidade = { apelido: "Ana", turma: "INFO1A" };
    const ficha = gerarFicha(progresso, new Date("2026-12-15T12:00:00Z"));
    expect(ficha.formato).toBe("algoforge-ficha");
    expect(ficha.geradoEm).toBe("2026-12-15T12:00:00.000Z");

    const lida = parseFicha(JSON.stringify(ficha));
    expect(lida?.progresso.identidade).toEqual({ apelido: "Ana", turma: "INFO1A" });
    expect(parseFicha("{}")).toBeNull();
    expect(parseFicha("não é json")).toBeNull();
  });

  it("mantém apenas a ficha mais recente por estudante e turma", () => {
    const antiga = gerarFicha(progressoInicial(), new Date("2026-12-01T10:00:00Z"));
    antiga.progresso.identidade = { apelido: "Ana", turma: "INFO1A" };
    antiga.progresso.laboratorio.execucoes = 1;

    const nova = gerarFicha(progressoInicial(), new Date("2026-12-02T10:00:00Z"));
    nova.progresso.identidade = { apelido: "ana", turma: "INFO1A" };
    nova.progresso.laboratorio.execucoes = 5;

    const outras = fichasExemplo(new Date("2026-11-20T10:00:00Z"));
    const resultado = mesclarFichas([antiga, ...outras], [nova]);

    expect(resultado.filter((ficha) => ficha.progresso.identidade.apelido.toLowerCase() === "ana")).toHaveLength(1);
    const ana = resultado.find((ficha) => ficha.progresso.identidade.apelido.toLowerCase() === "ana");
    expect(ana?.progresso.laboratorio.execucoes).toBe(5);
    expect(resultado).toHaveLength(3);
  });

  it("salva e carrega fichas do professor", () => {
    const armazenamento = armazenamentoMemoria();
    const fichas = fichasExemplo();
    salvarFichas(fichas, armazenamento);
    expect(carregarFichas(armazenamento)).toHaveLength(3);
    expect(carregarFichas(armazenamentoMemoria())).toEqual([]);
  });
});

describe("agregação da turma", () => {
  it("calcula indicadores por estudante e por bug", () => {
    const resumo = agregarTurma(fichasExemplo(new Date("2026-12-15T12:00:00Z")), BUGS_RESUMO);

    expect(resumo.alunos).toBe(3);
    expect(resumo.mediaConcluidas).toBeCloseTo(8 / 3);
    expect(resumo.taxaPrevisao).toBeCloseTo(7 / 9);
    expect(resumo.bugs.find((bug) => bug.id === "acumulador-nao-inicializado")).toMatchObject({
      resolvidos: 2,
      total: 3,
    });
    expect(resumo.bugs.find((bug) => bug.id === "laco-sem-incremento")).toMatchObject({
      resolvidos: 1,
      total: 3,
    });

    const carla = resumo.linhas.find((linha) => linha.apelido === "Carla");
    expect(carla).toMatchObject({
      turma: "INFO1B",
      acertos: 3,
      totalPrevisao: 3,
      previsaoConcluida: true,
      bugsResolvidos: 4,
      concluidas: 5,
    });
  });

  it("filtra por turma", () => {
    const resumo = agregarTurma(fichasExemplo(), BUGS_RESUMO, "info1a");
    expect(resumo.alunos).toBe(2);
    expect(resumo.linhas.every((linha) => linha.turma === "INFO1A")).toBe(true);
    expect(agregarTurma([], BUGS_RESUMO).alunos).toBe(0);
  });

  it("gera CSV com cabeçalho e campos escapados", () => {
    const resumo = agregarTurma(fichasExemplo(), BUGS_RESUMO);
    const csv = gerarCsv(resumo.linhas);
    const linhas = csv.split("\n");

    expect(linhas[0]).toBe(
      "apelido;turma;previsao_acertos;previsao_total;previsao_concluida;tentativas_previsao;bugs_resolvidos;dicas;atividades_concluidas;ultima_atividade",
    );
    expect(linhas).toHaveLength(4);
    expect(linhas[1]).toContain("Ana;INFO1A;3;3;sim");
    expect(csv).toContain("não");
  });
});
