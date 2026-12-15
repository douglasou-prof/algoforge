import { desafio01, type Desafio } from "./desafio01";

/**
 * Catálogo de desafios de previsão de saída. Cada desafio tem programas curtos
 * com laços, decisões, vetores e operadores div/mod; os casos de teste viram
 * traces dourados em tests/golden/predicao.
 */

const regressivo = `algoritmo regressivo
var
  n: inteiro
inicio
  leia(n)
  enquanto n > 0 faca
    escreva(n)
    n <- n - 1
  fimenquanto
  escreva("fim")
fim
`;

const fatorial = `algoritmo fatorial
var
  n: inteiro
  i: inteiro
  fat: inteiro
inicio
  leia(n)
  fat <- 1
  para i de 1 ate n faca
    fat <- fat * i
  fimpara
  escreva(fat)
fim
`;

const media = `algoritmo media
var
  a: inteiro
  b: inteiro
  c: inteiro
  soma: inteiro
  media: real
inicio
  leia(a)
  leia(b)
  leia(c)
  soma <- a + b + c
  media <- soma / 3
  escreva(media)
fim
`;

const parImpar = `algoritmo parimpar
var
  n: inteiro
  resto: inteiro
inicio
  leia(n)
  resto <- n mod 2
  se resto = 0 entao
    escreva("par")
  senao
    escreva("impar")
  fimse
fim
`;

const inverso = `algoritmo inverso
var
  n: inteiro
  digito: inteiro
  inv: inteiro
inicio
  leia(n)
  inv <- 0
  enquanto n > 0 faca
    digito <- n mod 10
    inv <- inv * 10 + digito
    n <- n div 10
  fimenquanto
  escreva(inv)
fim
`;

const contadorPares = `algoritmo pares
var
  n: inteiro
  i: inteiro
  total: inteiro
inicio
  leia(n)
  total <- 0
  para i de 1 ate n faca
    se i mod 2 = 0 entao
      total <- total + 1
    fimse
  fimpara
  escreva(total)
fim
`;

const potencia = `algoritmo potencia
var
  base: inteiro
  expoente: inteiro
  i: inteiro
  pot: inteiro
inicio
  leia(base)
  leia(expoente)
  pot <- 1
  i <- 0
  enquanto i < expoente faca
    pot <- pot * base
    i <- i + 1
  fimenquanto
  escreva(pot)
fim
`;

const tabuada = `algoritmo tabuada
var
  n: inteiro
  i: inteiro
inicio
  leia(n)
  para i de 1 ate 3 faca
    escreva(n * i)
  fimpara
fim
`;

const vetorMedia = `algoritmo vetormedia
var
  notas: vetor[4] de inteiro
  a: inteiro
  b: inteiro
  c: inteiro
  d: inteiro
  i: inteiro
  soma: inteiro
inicio
  leia(a)
  leia(b)
  leia(c)
  leia(d)
  notas[0] <- a
  notas[1] <- b
  notas[2] <- c
  notas[3] <- d
  soma <- 0
  para i de 0 ate 3 faca
    soma <- soma + notas[i]
  fimpara
  escreva(soma)
  escreva(soma / 4)
fim
`;

export const DESAFIOS_PREDICAO: Desafio[] = [
  desafio01,
  {
    id: "loop-regressivo",
    titulo: "Contagem regressiva",
    modulo: "representar",
    objetivos: ["OA2", "OA4"],
    enunciado:
      "O programa lê N e mostra N, N-1, ..., 1 e, no final, a palavra fim. Preveja o que aparece na tela para cada entrada.",
    contexto:
      "Uma tela de largada de corrida faz a contagem 3, 2, 1 e anuncia o início. O programa diminui a mesma variável que controla o laço.",
    programa: regressivo,
    casos: [
      { id: "n3", descricao: "Contagem de 3", entrada: { n: 3 }, saidaEsperada: "3 2 1 fim" },
      { id: "n1", descricao: "Contagem de 1", entrada: { n: 1 }, saidaEsperada: "1 fim" },
      {
        id: "n0",
        descricao: "Contagem de 0",
        entrada: { n: 0 },
        saidaEsperada: "fim",
        casoLimite: true,
      },
    ],
    dicas: [
      "A condição é n > 0: o laço executa enquanto n ainda vale mais que zero.",
      "Depois de escrever n, a linha n <- n - 1 diminui o valor em 1.",
      "Com N = 0 a condição já é falsa na primeira vez, então o laço não executa.",
    ],
    dificuldade: "fácil",
    tempoEstimadoMin: 8,
  },
  {
    id: "para-fatorial",
    titulo: "Fatorial com laço para",
    modulo: "representar",
    objetivos: ["OA3", "OA4"],
    enunciado:
      "O programa calcula o fatorial de N (N!). Preveja o resultado para cada entrada. Atenção ao valor inicial do acumulador.",
    contexto:
      "Uma loja calcula de quantas formas diferentes os clientes podem ocupar os lugares de uma fila. Para 5 clientes são 5! = 120 ordens.",
    programa: fatorial,
    casos: [
      { id: "n5", descricao: "5!", entrada: { n: 5 }, saidaEsperada: "120" },
      { id: "n3", descricao: "3!", entrada: { n: 3 }, saidaEsperada: "6" },
      {
        id: "n0",
        descricao: "0! (convenção matemática)",
        entrada: { n: 0 },
        saidaEsperada: "1",
        casoLimite: true,
      },
    ],
    dicas: [
      "Um acumulador de produto começa em 1, não em 0.",
      "Com N = 0 o para não executa nenhuma vez; o programa ainda escreve fat.",
      "Para N = 3, fat passa por 1, 2 e 6.",
    ],
    dificuldade: "fácil",
    tempoEstimadoMin: 8,
  },
  {
    id: "media-tres-notas",
    titulo: "Média com número real",
    modulo: "representar",
    objetivos: ["OA2", "OA6"],
    enunciado:
      "O programa lê três notas e mostra a média. Preveja a saída, inclusive o caso em que a média não é exata.",
    contexto:
      "O boletim mostra a média de três avaliações. Em alguns casos o resultado tem casas decimais.",
    programa: media,
    casos: [
      { id: "a", descricao: "Notas 2, 4 e 6", entrada: { a: 2, b: 4, c: 6 }, saidaEsperada: "4" },
      {
        id: "b",
        descricao: "Notas 1, 2 e 2 (média não exata)",
        entrada: { a: 1, b: 2, c: 2 },
        saidaEsperada: "1.6666666666666667",
      },
      {
        id: "c",
        descricao: "Todas as notas iguais a 10",
        entrada: { a: 10, b: 10, c: 10 },
        saidaEsperada: "10",
        casoLimite: true,
      },
    ],
    dicas: [
      "A soma é inteira, mas a média foi declarada como real.",
      "Quando a divisão não é exata, o resultado tem casas decimais.",
      "Atenção: o programa não arredonda nem limita casas.",
    ],
    dificuldade: "intermediário",
    tempoEstimadoMin: 8,
  },
  {
    id: "mod-par-ou-impar",
    titulo: "Par ou ímpar com mod",
    modulo: "representar",
    objetivos: ["OA3", "OA5"],
    enunciado:
      "O programa usa o operador mod para decidir se um número é par ou ímpar. Preveja a palavra que aparece para cada entrada.",
    contexto:
      "Um jogo de tabuleiro decide quem começa pelo resto da divisão de dois números por 2.",
    programa: parImpar,
    casos: [
      { id: "n7", descricao: "Número 7", entrada: { n: 7 }, saidaEsperada: "impar" },
      { id: "n4", descricao: "Número 4", entrada: { n: 4 }, saidaEsperada: "par" },
    ],
    dicas: [
      "Simule com o último dígito: 7 termina em 7, que dividido por 2 deixa resto 1.",
      "n mod 2 é o resto da divisão de n por 2.",
      "Se o resto é 0, a divisão foi exata.",
    ],
    dificuldade: "fácil",
    tempoEstimadoMin: 6,
  },
  {
    id: "inverter-digitos",
    titulo: "Inverter os dígitos",
    modulo: "representar",
    objetivos: ["OA4", "OA5", "OA7"],
    enunciado:
      "O programa lê um inteiro positivo e mostra o número escrito ao contrário, usando div e mod. Preveja a saída para cada caso.",
    contexto:
      "Um aplicativo de leitura de placas corrige números lidos ao contrário por uma câmera.",
    programa: inverso,
    casos: [
      { id: "n1234", descricao: "1234", entrada: { n: 1234 }, saidaEsperada: "4321" },
      { id: "n10", descricao: "10 (termina com zero)", entrada: { n: 10 }, saidaEsperada: "1" },
      {
        id: "n7",
        descricao: "Um único dígito",
        entrada: { n: 7 },
        saidaEsperada: "7",
        casoLimite: true,
      },
    ],
    dicas: [
      "n mod 10 dá o último dígito; n div 10 apaga o último dígito.",
      "O zero à direita some, porque 10 vira 01, que é escrito como 1.",
      "Para 1234, a cada volta inv recebe o dígito novo e empurra os anteriores para a esquerda.",
    ],
    dificuldade: "intermediário",
    tempoEstimadoMin: 10,
  },
  {
    id: "contar-pares",
    titulo: "Quantos pares de 1 a N",
    modulo: "representar",
    objetivos: ["OA3", "OA4"],
    enunciado:
      "O programa conta quantos números pares existem entre 1 e N. Preveja o valor mostrado para cada entrada.",
    contexto:
      "Uma sala tem cadeiras numeradas; as de número par ficam de um lado. Quantas cadeiras ficam desse lado?",
    programa: contadorPares,
    casos: [
      { id: "n10", descricao: "Até 10", entrada: { n: 10 }, saidaEsperada: "5" },
      { id: "n1", descricao: "Até 1", entrada: { n: 1 }, saidaEsperada: "0" },
    ],
    dicas: [
      "Os pares de 1 a 10 são 2, 4, 6, 8 e 10.",
      "O para vai de 1 até N, incluindo N.",
      "Para cada número o programa testa se o resto da divisão por 2 é zero.",
    ],
    dificuldade: "fácil",
    tempoEstimadoMin: 8,
  },
  {
    id: "potencia-enquanto",
    titulo: "Potência sem operador",
    modulo: "representar",
    objetivos: ["OA4", "OA6"],
    enunciado:
      "O programa calcula base elevada a expoente com multiplicações repetidas. Preveja o resultado para cada entrada.",
    contexto:
      "Uma planilha de financiamento precisa calcular juros compostos: o mesmo valor multiplicado várias vezes.",
    programa: potencia,
    casos: [
      {
        id: "b2e5",
        descricao: "2 elevado a 5",
        entrada: { base: 2, expoente: 5 },
        saidaEsperada: "32",
      },
      {
        id: "b3e0",
        descricao: "3 elevado a 0",
        entrada: { base: 3, expoente: 0 },
        saidaEsperada: "1",
        casoLimite: true,
      },
    ],
    dicas: [
      "Com base 2 e expoente 5, pot dobra a cada volta: 2, 4, 8, 16 e 32.",
      "O laço executa tantas vezes quanto o expoente.",
      "Qualquer número elevado a 0 vale 1 quando o laço não executa.",
    ],
    dificuldade: "intermediário",
    tempoEstimadoMin: 8,
  },
  {
    id: "tabuada-para",
    titulo: "Tabuada curta",
    modulo: "representar",
    objetivos: ["OA2", "OA4"],
    enunciado:
      "O programa mostra os três primeiros múltiplos de N. Preveja o que aparece na tela.",
    contexto:
      "Um caderno de tabuada de bolso mostra apenas as três primeiras linhas.",
    programa: tabuada,
    casos: [
      { id: "n3", descricao: "N = 3", entrada: { n: 3 }, saidaEsperada: "3 6 9" },
      { id: "n0", descricao: "N = 0", entrada: { n: 0 }, saidaEsperada: "0 0 0", casoLimite: true },
    ],
    dicas: [
      "Com N = 3, a tela mostra 3, depois 6 e depois 9, um por linha.",
      "O para executa três vezes, com i valendo 1, 2 e 3.",
      "Com N = 0 todos os produtos são zero, mas o laço ainda executa três vezes.",
    ],
    dificuldade: "fácil",
    tempoEstimadoMin: 6,
  },
  {
    id: "vetor-media-notas",
    titulo: "Média de um vetor",
    modulo: "representar",
    objetivos: ["OA4", "OA9"],
    enunciado:
      "O programa guarda quatro notas em um vetor, soma e mostra a soma e a média. Preveja as duas saídas.",
    contexto:
      "O boletim guarda as notas de quatro bimestres antes de calcular a média final.",
    programa: vetorMedia,
    casos: [
      {
        id: "a",
        descricao: "Notas 6, 7, 8 e 9",
        entrada: { a: 6, b: 7, c: 8, d: 9 },
        saidaEsperada: "30 7.5",
      },
      {
        id: "b",
        descricao: "Notas 5, 5, 6 e 6",
        entrada: { a: 5, b: 5, c: 6, d: 6 },
        saidaEsperada: "22 5.5",
        casoLimite: true,
      },
    ],
    dicas: [
      "Some as quatro notas de cabeça e depois divida o total por 4.",
      "O vetor tem tamanho 4, então as posições são 0, 1, 2 e 3.",
      "A soma é inteira; a divisão por 4 pode gerar casas decimais.",
    ],
    dificuldade: "intermediário",
    tempoEstimadoMin: 10,
  },
];

export function desafioPredicaoPorId(id: string): Desafio | undefined {
  return DESAFIOS_PREDICAO.find((desafio) => desafio.id === id);
}
