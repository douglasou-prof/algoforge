import type { CasoDeTeste } from "./desafio01";

export interface Causa {
  id: string;
  texto: string;
}

export interface Bug {
  id: string;
  titulo: string;
  modulo: string;
  dificuldade: string;
  objetivos: string[];
  enunciado: string;
  contexto: string;
  /** Programa com o defeito, numerado a partir de 1 para o estudante. */
  programa: string;
  /** Linha (1-based) que provoca o defeito. */
  linhaSuspeita: number;
  /** Trecho esperado nessa linha; usado nos testes para evitar desalinhamento. */
  trechoSuspeito: string;
  causaCorreta: string;
  causas: Causa[];
  dicas: string[];
  casos: CasoDeTeste[];
  /** Caso usado na investigação inicial. */
  casoRevelador: string;
  /** Programa corrigido, usado nos testes e como solução de referência. */
  correcao: string;
  explicacao: string;
  /** Limite menor para investigar laços infinitos sem travar a interface. */
  limiteInvestigacao?: number;
}

const CAUSAS: Record<string, Causa> = {
  acumulador: {
    id: "acumulador",
    texto: "A variável acumuladora é usada antes de receber um valor inicial.",
  },
  condicao: {
    id: "condicao",
    texto: "A condição do laço está invertida em relação ao intervalo que deve ser percorrido.",
  },
  indice: {
    id: "indice",
    texto: "O índice acessado está fora dos limites do vetor.",
  },
  incremento: {
    id: "incremento",
    texto: "O laço não atualiza a variável de controle, então nunca termina.",
  },
};

const ORDEM = ["acumulador", "condicao", "indice", "incremento"] as const;

function causas(correta: string): Causa[] {
  return ORDEM.map((id) => CAUSAS[id]).sort((a, b) =>
    a.id === correta ? -1 : b.id === correta ? 1 : 0,
  );
}

const programaAcumulador = `algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  leia(n)
  i <- 1
  enquanto i <= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;

const correcaoAcumulador = `algoritmo soma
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

const programaCondicao = `algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  leia(n)
  i <- 1
  soma <- 0
  enquanto i >= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;

const correcaoCondicao = `algoritmo soma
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

const programaIndice = `algoritmo ultima_nota
var
  notas: vetor[5] de inteiro
  i: inteiro
inicio
  para i de 0 ate 4 faca
    notas[i] <- i * 10
  fimpara
  escreva(notas[5])
fim
`;

const correcaoIndice = `algoritmo ultima_nota
var
  notas: vetor[5] de inteiro
  i: inteiro
inicio
  para i de 0 ate 4 faca
    notas[i] <- i * 10
  fimpara
  escreva(notas[4])
fim
`;

const programaIncremento = `algoritmo contagem
var
  n: inteiro
  i: inteiro
  passos: inteiro
inicio
  leia(n)
  i <- 0
  passos <- 0
  enquanto i < n faca
    passos <- passos + 1
  fimenquanto
  escreva(passos)
fim
`;

const correcaoIncremento = `algoritmo contagem
var
  n: inteiro
  i: inteiro
  passos: inteiro
inicio
  leia(n)
  i <- 0
  passos <- 0
  enquanto i < n faca
    passos <- passos + 1
    i <- i + 1
  fimenquanto
  escreva(passos)
fim
`;

export const BUGS: Bug[] = [
  {
    id: "acumulador-nao-inicializado",
    titulo: "O placar que começa quebrado",
    modulo: "representar",
    dificuldade: "fácil",
    objetivos: ["OA3", "OA4", "OA7"],
    enunciado:
      "O programa deveria somar os números de 1 até N, mas a primeira execução termina com erro. Encontre a linha que usa um valor que ainda não existe e corrija o programa.",
    contexto:
      "Um placar de jogo soma os pontos de cada rodada. O acumulador foi declarado, mas ninguém disse de quanto ele começa.",
    programa: programaAcumulador,
    linhaSuspeita: 10,
    trechoSuspeito: "soma <- soma + i",
    causaCorreta: "acumulador",
    causas: causas("acumulador"),
    dicas: [
      "Execute o programa com N = 5 e leia a mensagem de erro: ela indica a linha exata.",
      "Antes do laço, o valor de soma aparece como indefinido. O primeiro uso é soma + i.",
      "O acumulador precisa começar no elemento neutro da adição, antes de entrar no laço.",
    ],
    casos: [
      { id: "n5", descricao: "Caso do enunciado", entrada: { n: 5 }, saidaEsperada: "15" },
      { id: "n1", descricao: "N igual a 1", entrada: { n: 1 }, saidaEsperada: "1" },
      {
        id: "n0",
        descricao: "Caso-limite com N igual a zero",
        entrada: { n: 0 },
        saidaEsperada: "0",
        casoLimite: true,
      },
    ],
    casoRevelador: "n5",
    correcao: correcaoAcumulador,
    explicacao:
      "O erro é de inicialização: soma é usada no laço antes de receber um valor. Inicializar soma com 0 antes do laço preserva a soma e também garante a saída 0 quando N é zero, pois o laço não executa e o programa ainda escreve o acumulador.",
  },
  {
    id: "condicao-invertida",
    titulo: "O laço que olha para o lado errado",
    modulo: "representar",
    dificuldade: "fácil",
    objetivos: ["OA3", "OA4", "OA7"],
    enunciado:
      "Este programa deveria somar de 1 até N, mas devolve 0 para N = 5. A execução não dá erro: o defeito está na condição que decide se o laço continua. Aponte a linha e corrija.",
    contexto:
      "O mesmo placar da atividade anterior, agora com um sinal trocado na comparação. Erros de lógica silenciosos são os mais difíceis de perceber no teste de mesa.",
    programa: programaCondicao,
    linhaSuspeita: 10,
    trechoSuspeito: "enquanto i >= n faca",
    causaCorreta: "condicao",
    causas: causas("condicao"),
    dicas: [
      "Execute com N = 5 e compare a saída esperada (15) com a obtida.",
      "Para percorrer 1, 2, 3, 4 e 5, o laço deve continuar enquanto i não passar de N.",
      "Troque >= por <= na condição do enquanto.",
    ],
    casos: [
      { id: "n5", descricao: "Caso do enunciado", entrada: { n: 5 }, saidaEsperada: "15" },
      { id: "n1", descricao: "N igual a 1", entrada: { n: 1 }, saidaEsperada: "1" },
      {
        id: "n0",
        descricao: "Caso-limite com N igual a zero",
        entrada: { n: 0 },
        saidaEsperada: "0",
        casoLimite: true,
      },
    ],
    casoRevelador: "n5",
    correcao: correcaoCondicao,
    explicacao:
      "Com i começando em 1, a condição i >= n é falsa para N = 5 e o laço nunca executa; por isso a saída é 0. Para N = 1 a condição é verdadeira e i cresce sem parar, até o limite de passos. A correção é i <= n, que percorre exatamente 1 até N.",
  },
  {
    id: "indice-fora-do-vetor",
    titulo: "A última nota que não existe",
    modulo: "representar",
    dificuldade: "intermediário",
    objetivos: ["OA4", "OA7", "OA9"],
    enunciado:
      "O programa preenche um vetor de cinco notas e deveria mostrar a última delas, mas termina com erro de índice. Descubra qual posição foi acessada e corrija.",
    contexto:
      "Um boletim guarda cinco notas nas posições 0 a 4. Alguém tentou ler a sexta posição para pegar a última nota.",
    programa: programaIndice,
    linhaSuspeita: 9,
    trechoSuspeito: "escreva(notas[5])",
    causaCorreta: "indice",
    causas: causas("indice"),
    dicas: [
      "Execute o programa: a mensagem de erro informa o índice e o tamanho do vetor.",
      "Um vetor de tamanho 5 tem posições válidas de 0 a 4.",
      "A última nota preenchida pelo para está na posição 4.",
    ],
    casos: [{ id: "fixo", descricao: "Vetor preenchido de 0 a 4", entrada: {}, saidaEsperada: "40" }],
    casoRevelador: "fixo",
    correcao: correcaoIndice,
    explicacao:
      "O vetor notas tem tamanho 5, então os índices válidos são 0, 1, 2, 3 e 4. A leitura de notas[5] está fora do limite e o interpretador interrompe a execução. A correção é ler notas[4], a última posição preenchida pelo laço.",
  },
  {
    id: "laco-sem-incremento",
    titulo: "O contador que nunca anda",
    modulo: "representar",
    dificuldade: "intermediário",
    objetivos: ["OA4", "OA7", "OA9"],
    enunciado:
      "O programa deveria contar quantos passos são necessários para chegar a N, mas a execução não termina. Descubra qual linha deveria atualizar a variável de controle e corrija.",
    contexto:
      "Uma catraca conta voltas até atingir a meta. A catraca gira, mas o contador de voltas nunca avança, e o laço fica preso para sempre.",
    programa: programaIncremento,
    linhaSuspeita: 11,
    trechoSuspeito: "passos <- passos + 1",
    causaCorreta: "incremento",
    causas: causas("incremento"),
    dicas: [
      "Execute com N = 3 e observe o limite de passos: o laço não termina.",
      "Quem deveria crescer a cada volta para que i < n deixe de ser verdade?",
      "Falta atualizar i dentro do laço, logo depois de somar um passo.",
    ],
    casos: [
      { id: "n3", descricao: "Meta de 3 passos", entrada: { n: 3 }, saidaEsperada: "3" },
      {
        id: "n0",
        descricao: "Caso-limite com meta zero",
        entrada: { n: 0 },
        saidaEsperada: "0",
        casoLimite: true,
      },
    ],
    casoRevelador: "n3",
    limiteInvestigacao: 400,
    correcao: correcaoIncremento,
    explicacao:
      "A variável i é a condição de parada, mas nada a altera dentro do laço: i < n continua verdadeiro para sempre. A correção é acrescentar i <- i + 1 dentro do laço. Para N = 0 o laço nem executa e a saída já era 0, o que mostra por que um caso-limite sozinho não revela esse defeito.",
  },
];
