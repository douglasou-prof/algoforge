/** Identificação e autoria do OVA, exibida no rodapé do AlgoForge. */
export const OVA = {
  numero: 41,
  slug: "ova-41-algoforge",
  titulo: "AlgoForge — Fábrica de Lógica e Depuração",
  disciplina: "Algoritmos e Lógica de Programação",
  categoria: "Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)",
  autor: {
    nome: "Douglas Barbosa Sousa",
    cargo: "Docente EBTT",
    instituicao: "Instituto Federal do Paraná (IFPR)",
    campus: "Campus Assis Chateaubriand",
  },
  ano: 2026,
  licencaConteudo: "CC BY-NC-SA 4.0",
  licencaCodigo: "MIT",
  repositorio: "https://github.com/douglasou-prof/ova-41-algoforge",
} as const;

/** Texto curto de autoria, no formato usado nos demais OVAs. */
export const CREDITO = `${OVA.autor.nome}, IFPR ${OVA.autor.campus}`;
