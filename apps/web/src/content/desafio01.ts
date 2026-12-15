export interface CasoDeTeste {
  id: string;
  descricao: string;
  entrada: Record<string, number>;
  saidaEsperada: string;
  casoLimite?: boolean;
}

export interface Desafio {
  id: string;
  titulo: string;
  modulo: string;
  objetivos: string[];
  enunciado: string;
  contexto: string;
  programa: string;
  casos: CasoDeTeste[];
  dicas: string[];
  dificuldade: string;
  tempoEstimadoMin: number;
}

export const programaSoma = `algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  leia(n)
  i <- 1
  soma <- 0
  enquanto i <= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;

export const desafio01: Desafio = {
  id: "loop-soma-1",
  titulo: "Soma de 1 a N",
  modulo: "representar",
  objetivos: ["OA2", "OA3", "OA4"],
  enunciado:
    "Leia um número inteiro N e mostre a soma de todos os números de 1 até N. O programa usa um laço enquanto e uma variável acumuladora.",
  contexto:
    "Um placar de jogo soma pontos a cada rodada. O total precisa ser calculado sem depender de uma fórmula pronta.",
  programa: programaSoma,
  casos: [
    {
      id: "t1",
      descricao: "Caso do enunciado",
      entrada: { n: 5 },
      saidaEsperada: "15",
    },
    {
      id: "t2",
      descricao: "N igual a 1",
      entrada: { n: 1 },
      saidaEsperada: "1",
    },
    {
      id: "t3",
      descricao: "Caso-limite com N igual a zero",
      entrada: { n: 0 },
      saidaEsperada: "0",
      casoLimite: true,
    },
  ],
  dicas: [
    "O acumulador precisa começar em um valor que não altere a soma.",
    "Pense no elemento neutro da adição: qual valor somado a qualquer número mantém o resultado?",
    "Na linha 9, atribua 0 à variável soma antes de entrar no laço.",
  ],
  dificuldade: "intermediário",
  tempoEstimadoMin: 15,
};
