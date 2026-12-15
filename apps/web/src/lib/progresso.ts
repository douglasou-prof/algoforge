/**
 * Progresso local do estudante e fichas compartilhadas com o professor.
 * Nada sai do navegador: a ficha é um JSON que o estudante exporta e o
 * professor importa no painel da turma.
 */

export const CHAVE_PROGRESSO = "algoforge:progresso:v1";
export const CHAVE_FICHAS = "algoforge:fichas:v1";

export interface Identidade {
  apelido: string;
  turma: string;
}

export interface RegistroPrevisao {
  tentativas: number;
  acertos: number;
  total: number;
  concluido: boolean;
  dicas: number;
  rascunho: Record<string, string>;
  atualizadoEm: string | null;
}

export interface RegistroBug {
  diagnosticos: number;
  tentativasCorrecao: number;
  concluido: boolean;
  dicas: number;
  atualizadoEm: string | null;
}

export interface Progresso {
  versao: 1;
  identidade: Identidade;
  previsao: Record<string, RegistroPrevisao>;
  bugs: Record<string, RegistroBug>;
  laboratorio: { execucoes: number };
}

export interface Ficha {
  formato: "algoforge-ficha";
  versao: 1;
  geradoEm: string;
  progresso: Progresso;
}

export function progressoInicial(): Progresso {
  return {
    versao: 1,
    identidade: { apelido: "", turma: "" },
    previsao: {},
    bugs: {},
    laboratorio: { execucoes: 0 },
  };
}

export function registroPrevisaoInicial(total: number): RegistroPrevisao {
  return {
    tentativas: 0,
    acertos: 0,
    total,
    concluido: false,
    dicas: 0,
    rascunho: {},
    atualizadoEm: null,
  };
}

export function registroBugInicial(): RegistroBug {
  return {
    diagnosticos: 0,
    tentativasCorrecao: 0,
    concluido: false,
    dicas: 0,
    atualizadoEm: null,
  };
}

function inteiro(valor: unknown, padrao = 0): number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0
    ? Math.floor(valor)
    : padrao;
}

function texto(valor: unknown, padrao = ""): string {
  return typeof valor === "string" ? valor : padrao;
}

function rascunho(valor: unknown): Record<string, string> {
  if (!valor || typeof valor !== "object") return {};
  const saida: Record<string, string> = {};
  for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
    if (typeof item === "string") saida[chave] = item;
  }
  return saida;
}

/** Aceita qualquer objeto vindo do armazenamento e devolve um progresso válido. */
export function normalizarProgresso(bruto: unknown): Progresso {
  const base = progressoInicial();
  if (!bruto || typeof bruto !== "object") return base;
  const dado = bruto as Record<string, unknown>;
  const identidade = (dado.identidade ?? {}) as Record<string, unknown>;

  const previsao: Record<string, RegistroPrevisao> = {};
  if (dado.previsao && typeof dado.previsao === "object") {
    for (const [id, valor] of Object.entries(dado.previsao as Record<string, unknown>)) {
      const item = (valor ?? {}) as Record<string, unknown>;
      const total = inteiro(item.total);
      previsao[id] = {
        tentativas: inteiro(item.tentativas),
        acertos: Math.min(inteiro(item.acertos), total),
        total,
        concluido: item.concluido === true,
        dicas: inteiro(item.dicas),
        rascunho: rascunho(item.rascunho),
        atualizadoEm: typeof item.atualizadoEm === "string" ? item.atualizadoEm : null,
      };
    }
  }

  const bugs: Record<string, RegistroBug> = {};
  if (dado.bugs && typeof dado.bugs === "object") {
    for (const [id, valor] of Object.entries(dado.bugs as Record<string, unknown>)) {
      const item = (valor ?? {}) as Record<string, unknown>;
      bugs[id] = {
        diagnosticos: inteiro(item.diagnosticos),
        tentativasCorrecao: inteiro(item.tentativasCorrecao),
        concluido: item.concluido === true,
        dicas: inteiro(item.dicas),
        atualizadoEm: typeof item.atualizadoEm === "string" ? item.atualizadoEm : null,
      };
    }
  }

  const laboratorio = (dado.laboratorio ?? {}) as Record<string, unknown>;

  return {
    versao: 1,
    identidade: {
      apelido: texto(identidade.apelido),
      turma: texto(identidade.turma).toUpperCase(),
    },
    previsao,
    bugs,
    laboratorio: { execucoes: inteiro(laboratorio.execucoes) },
  };
}

function armazenamentoPadrao(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function carregarProgresso(armazenamento = armazenamentoPadrao()): Progresso {
  if (!armazenamento) return progressoInicial();
  try {
    const bruto = armazenamento.getItem(CHAVE_PROGRESSO);
    return bruto ? normalizarProgresso(JSON.parse(bruto)) : progressoInicial();
  } catch {
    return progressoInicial();
  }
}

export function salvarProgresso(progresso: Progresso, armazenamento = armazenamentoPadrao()): void {
  if (!armazenamento) return;
  try {
    armazenamento.setItem(CHAVE_PROGRESSO, JSON.stringify(progresso));
  } catch {
    // Armazenamento cheio ou bloqueado: o progresso continua apenas na memória.
  }
}

export interface Resumo {
  concluidas: number;
  total: number;
  bugsResolvidos: number;
  bugsTotal: number;
  dicas: number;
}

export function resumo(
  progresso: Progresso,
  bugsTotal: number,
  desafios: { id: string }[] = [{ id: "loop-soma-1" }],
): Resumo {
  const previsaoConcluida = desafios.filter((item) => progresso.previsao[item.id]?.concluido).length;
  const bugsResolvidos = Object.values(progresso.bugs).filter((item) => item.concluido).length;
  const dicas =
    Object.values(progresso.previsao).reduce((soma, item) => soma + item.dicas, 0) +
    Object.values(progresso.bugs).reduce((soma, item) => soma + item.dicas, 0);
  return {
    concluidas: previsaoConcluida + bugsResolvidos,
    total: desafios.length + bugsTotal,
    bugsResolvidos,
    bugsTotal,
    dicas,
  };
}

export function gerarFicha(progresso: Progresso, agora = new Date()): Ficha {
  return {
    formato: "algoforge-ficha",
    versao: 1,
    geradoEm: agora.toISOString(),
    progresso: normalizarProgresso(progresso),
  };
}

export function parseFicha(texto: string): Ficha | null {
  try {
    const bruto = JSON.parse(texto) as Record<string, unknown>;
    if (bruto.formato !== "algoforge-ficha" || bruto.versao !== 1) return null;
    return {
      formato: "algoforge-ficha",
      versao: 1,
      geradoEm: typeof bruto.geradoEm === "string" ? bruto.geradoEm : new Date(0).toISOString(),
      progresso: normalizarProgresso(bruto.progresso),
    };
  } catch {
    return null;
  }
}

/** Uma ficha por estudante e turma; a mais recente substitui a anterior. */
export function mesclarFichas(atuais: Ficha[], novas: Ficha[]): Ficha[] {
  const mapa = new Map<string, Ficha>();
  for (const ficha of [...atuais, ...novas]) {
    const { apelido, turma } = ficha.progresso.identidade;
    const chave = `${turma}::${apelido.toLowerCase()}`;
    const anterior = mapa.get(chave);
    if (!anterior || anterior.geradoEm <= ficha.geradoEm) mapa.set(chave, ficha);
  }
  return [...mapa.values()].sort((a, b) =>
    `${a.progresso.identidade.turma}${a.progresso.identidade.apelido}`.localeCompare(
      `${b.progresso.identidade.turma}${b.progresso.identidade.apelido}`,
    ),
  );
}

export function carregarFichas(armazenamento = armazenamentoPadrao()): Ficha[] {
  if (!armazenamento) return [];
  try {
    const bruto = armazenamento.getItem(CHAVE_FICHAS);
    const lista = bruto ? (JSON.parse(bruto) as unknown[]) : [];
    if (!Array.isArray(lista)) return [];
    return lista
      .map((item) => parseFicha(JSON.stringify(item)))
      .filter((item): item is Ficha => item !== null);
  } catch {
    return [];
  }
}

export function salvarFichas(fichas: Ficha[], armazenamento = armazenamentoPadrao()): void {
  if (!armazenamento) return;
  try {
    armazenamento.setItem(CHAVE_FICHAS, JSON.stringify(fichas));
  } catch {
    // Sem armazenamento, o painel continua com as fichas da sessão.
  }
}

export interface LinhaTurma {
  apelido: string;
  turma: string;
  acertos: number;
  totalPrevisao: number;
  previsaoConcluida: boolean;
  tentativasPrevisao: number;
  bugsResolvidos: number;
  dicas: number;
  concluidas: number;
  ultimaAtividade: string | null;
}

export interface ResumoBug {
  id: string;
  titulo: string;
  resolvidos: number;
  total: number;
}

export interface ResumoTurma {
  alunos: number;
  mediaConcluidas: number;
  taxaPrevisao: number;
  dicas: number;
  bugs: ResumoBug[];
  linhas: LinhaTurma[];
}

function ultimaAtividade(progresso: Progresso): string | null {
  const datas = [
    ...Object.values(progresso.previsao).map((item) => item.atualizadoEm),
    ...Object.values(progresso.bugs).map((item) => item.atualizadoEm),
  ].filter((data): data is string => typeof data === "string");
  return datas.sort().at(-1) ?? null;
}

export function agregarTurma(
  fichas: Ficha[],
  bugs: { id: string; titulo: string }[],
  turma?: string,
): ResumoTurma {
  const filtradas = turma
    ? fichas.filter((ficha) => ficha.progresso.identidade.turma === turma.toUpperCase())
    : fichas;

  const linhas = filtradas.map((ficha): LinhaTurma => {
    const p = ficha.progresso;
    const previsao = Object.values(p.previsao)[0];
    const resolvidos = bugs.filter((bug) => p.bugs[bug.id]?.concluido).length;
    return {
      apelido: p.identidade.apelido || "Sem apelido",
      turma: p.identidade.turma,
      acertos: previsao?.acertos ?? 0,
      totalPrevisao: previsao?.total ?? 0,
      previsaoConcluida: previsao?.concluido ?? false,
      tentativasPrevisao: previsao?.tentativas ?? 0,
      bugsResolvidos: resolvidos,
      dicas:
        Object.values(p.previsao).reduce((soma, item) => soma + item.dicas, 0) +
        Object.values(p.bugs).reduce((soma, item) => soma + item.dicas, 0),
      concluidas: (previsao?.concluido ? 1 : 0) + resolvidos,
      ultimaAtividade: ultimaAtividade(p),
    };
  });

  const alunos = linhas.length;
  const totalAcertos = linhas.reduce((soma, linha) => soma + linha.acertos, 0);
  const totalCasos = linhas.reduce((soma, linha) => soma + linha.totalPrevisao, 0);
  const totalConcluidas = linhas.reduce((soma, linha) => soma + linha.concluidas, 0);

  return {
    alunos,
    mediaConcluidas: alunos > 0 ? totalConcluidas / alunos : 0,
    taxaPrevisao: totalCasos > 0 ? totalAcertos / totalCasos : 0,
    dicas: linhas.reduce((soma, linha) => soma + linha.dicas, 0),
    bugs: bugs.map((bug) => ({
      id: bug.id,
      titulo: bug.titulo,
      resolvidos: filtradas.filter((ficha) => ficha.progresso.bugs[bug.id]?.concluido).length,
      total: alunos,
    })),
    linhas,
  };
}

function celulaCsv(valor: string | number | boolean | null): string {
  const texto = valor === null ? "" : String(valor);
  return /[;"\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function gerarCsv(linhas: LinhaTurma[]): string {
  const cabecalho = [
    "apelido",
    "turma",
    "previsao_acertos",
    "previsao_total",
    "previsao_concluida",
    "tentativas_previsao",
    "bugs_resolvidos",
    "dicas",
    "atividades_concluidas",
    "ultima_atividade",
  ];
  const corpo = linhas.map((linha) =>
    [
      linha.apelido,
      linha.turma,
      linha.acertos,
      linha.totalPrevisao,
      linha.previsaoConcluida ? "sim" : "não",
      linha.tentativasPrevisao,
      linha.bugsResolvidos,
      linha.dicas,
      linha.concluidas,
      linha.ultimaAtividade ?? "",
    ]
      .map(celulaCsv)
      .join(";"),
  );
  return [cabecalho.join(";"), ...corpo].join("\n");
}

/** Três fichas fictícias para demonstrar o painel sem depender de estudantes reais. */
const DATA_EXEMPLO = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

export function fichasExemplo(agora = DATA_EXEMPLO): Ficha[] {
  const base = (apelido: string, turma: string): Progresso => {
    const p = progressoInicial();
    p.identidade = { apelido, turma };
    return p;
  };

  const ana = base("Ana", "INFO1A");
  ana.previsao["loop-soma-1"] = {
    ...registroPrevisaoInicial(3),
    tentativas: 2,
    acertos: 3,
    concluido: true,
    dicas: 1,
    atualizadoEm: agora.toISOString(),
  };
  ana.bugs["acumulador-nao-inicializado"] = {
    ...registroBugInicial(),
    diagnosticos: 1,
    tentativasCorrecao: 1,
    concluido: true,
    atualizadoEm: agora.toISOString(),
  };
  ana.bugs["condicao-invertida"] = {
    ...registroBugInicial(),
    diagnosticos: 2,
    tentativasCorrecao: 1,
    concluido: true,
    dicas: 1,
    atualizadoEm: agora.toISOString(),
  };

  const bruno = base("Bruno", "INFO1A");
  bruno.previsao["loop-soma-1"] = {
    ...registroPrevisaoInicial(3),
    tentativas: 1,
    acertos: 1,
    concluido: false,
    dicas: 2,
    atualizadoEm: agora.toISOString(),
  };
  bruno.bugs["acumulador-nao-inicializado"] = {
    ...registroBugInicial(),
    diagnosticos: 3,
    tentativasCorrecao: 2,
    concluido: false,
    dicas: 2,
    atualizadoEm: agora.toISOString(),
  };

  const carla = base("Carla", "INFO1B");
  carla.previsao["loop-soma-1"] = {
    ...registroPrevisaoInicial(3),
    tentativas: 1,
    acertos: 3,
    concluido: true,
    atualizadoEm: agora.toISOString(),
  };
  for (const id of [
    "acumulador-nao-inicializado",
    "condicao-invertida",
    "indice-fora-do-vetor",
    "laco-sem-incremento",
  ]) {
    carla.bugs[id] = {
      ...registroBugInicial(),
      diagnosticos: 1,
      tentativasCorrecao: 1,
      concluido: true,
      atualizadoEm: agora.toISOString(),
    };
  }

  return [ana, bruno, carla].map((p) => gerarFicha(p, agora));
}
