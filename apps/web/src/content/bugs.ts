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
  troca: {
    id: "troca",
    texto: "As atribuições da troca usam a variável já sobrescrita, então o valor original se perde.",
  },
  divisao: {
    id: "divisao",
    texto: "A divisão é inteira e descarta a parte decimal, mas o resultado deveria ser real.",
  },
  limite: {
    id: "limite",
    texto: "O laço para antes da última posição do vetor, então o último elemento fica de fora.",
  },
  logica: {
    id: "logica",
    texto: "A condição usa ou onde deveria usar e, então aceita valores fora do intervalo.",
  },
};

const ORDEM = [
  "acumulador",
  "condicao",
  "indice",
  "incremento",
  "troca",
  "divisao",
  "limite",
  "logica",
] as const;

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

const programaTroca = `algoritmo troca
var
  a: inteiro
  b: inteiro
  aux: inteiro
inicio
  leia(a)
  leia(b)
  se a > b entao
    a <- b
    b <- a
  fimse
  escreva(a)
  escreva(b)
fim
`;

const correcaoTroca = `algoritmo troca
var
  a: inteiro
  b: inteiro
  aux: inteiro
inicio
  leia(a)
  leia(b)
  se a > b entao
    aux <- a
    a <- b
    b <- aux
  fimse
  escreva(a)
  escreva(b)
fim
`;

const programaDivisao = `algoritmo media
var
  a: inteiro
  b: inteiro
  c: inteiro
  soma: inteiro
  media: inteiro
inicio
  leia(a)
  leia(b)
  leia(c)
  soma <- a + b + c
  media <- soma div 3
  escreva(media)
fim
`;

const correcaoDivisao = `algoritmo media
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

const programaLimite = `algoritmo soma_vetor
var
  notas: vetor[4] de inteiro
  i: inteiro
  soma: inteiro
inicio
  notas[0] <- 4
  notas[1] <- 7
  notas[2] <- 10
  notas[3] <- 13
  soma <- 0
  para i de 0 ate 2 faca
    soma <- soma + notas[i]
  fimpara
  escreva(soma)
fim
`;

const correcaoLimite = `algoritmo soma_vetor
var
  notas: vetor[4] de inteiro
  i: inteiro
  soma: inteiro
inicio
  notas[0] <- 4
  notas[1] <- 7
  notas[2] <- 10
  notas[3] <- 13
  soma <- 0
  para i de 0 ate 3 faca
    soma <- soma + notas[i]
  fimpara
  escreva(soma)
fim
`;

const programaLogica = `algoritmo dentro
var
  n: inteiro
inicio
  leia(n)
  se n >= 10 ou n <= 20 entao
    escreva("dentro")
  senao
    escreva("fora")
  fimse
fim
`;

const correcaoLogica = `algoritmo dentro
var
  n: inteiro
inicio
  leia(n)
  se n >= 10 e n <= 20 entao
    escreva("dentro")
  senao
    escreva("fora")
  fimse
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
  {
    id: "troca-sem-auxiliar",
    titulo: "A troca que apaga o primeiro valor",
    modulo: "representar",
    dificuldade: "intermediário",
    objetivos: ["OA3", "OA7"],
    enunciado:
      "O programa deveria mostrar dois números em ordem crescente. Com 8 e 3 ele mostra 3 e 3. Descubra qual linha apaga o valor original e corrija a troca.",
    contexto:
      "Duas equipes precisam trocar de lugar na fila. Sem guardar um dos lugares, a segunda pessoa pisa em cima da primeira.",
    programa: programaTroca,
    linhaSuspeita: 10,
    trechoSuspeito: "a <- b",
    causaCorreta: "troca",
    causas: causas("troca"),
    dicas: [
      "Execute com 8 e 3 e veja os dois valores mostrados.",
      "Quando a linha a <- b executa, o valor antigo de a some para sempre.",
      "Guarde a em uma variável auxiliar antes de copiar b para a.",
    ],
    casos: [
      { id: "83", descricao: "8 e 3 (fora de ordem)", entrada: { a: 8, b: 3 }, saidaEsperada: "3 8" },
      { id: "25", descricao: "2 e 5 (já em ordem)", entrada: { a: 2, b: 5 }, saidaEsperada: "2 5" },
    ],
    casoRevelador: "83",
    correcao: correcaoTroca,
    explicacao:
      "Na troca direta, a primeira atribuição sobrescreve a e o valor original se perde: b recebe o novo a, que já é b. Com a entrada 2 e 5 o programa acerta porque a troca não acontece, o que mostra por que um único caso não basta. A correção guarda a em aux antes de sobrescrever.",
  },
  {
    id: "divisao-inteira-na-media",
    titulo: "A média que perde a vírgula",
    modulo: "representar",
    dificuldade: "intermediário",
    objetivos: ["OA2", "OA6", "OA7"],
    enunciado:
      "O programa deveria mostrar a média real de três notas. Para 1, 2 e 2 ele mostra 1. Corrija o cálculo sem mudar a fórmula.",
    contexto:
      "O boletim mostra a média com casas decimais. Com div, o resultado é cortado e a nota parece mais baixa do que é.",
    programa: programaDivisao,
    linhaSuspeita: 13,
    trechoSuspeito: "media <- soma div 3",
    causaCorreta: "divisao",
    causas: causas("divisao"),
    dicas: [
      "Execute com 1, 2 e 2: a soma é 5, e a saída é 1.",
      "div descarta a parte decimal; a divisão real usa /.",
      "A variável media também precisa ser do tipo real para guardar o resultado.",
    ],
    casos: [
      { id: "122", descricao: "1, 2 e 2 (média não exata)", entrada: { a: 1, b: 2, c: 2 }, saidaEsperada: "1.6666666666666667" },
      { id: "246", descricao: "2, 4 e 6 (média exata)", entrada: { a: 2, b: 4, c: 6 }, saidaEsperada: "4" },
    ],
    casoRevelador: "122",
    correcao: correcaoDivisao,
    explicacao:
      "O programa usa a divisão inteira e uma variável inteira: 5 div 3 dá 1, sem o resto. A correção declara media como real e troca div por /. Para 2, 4 e 6 o erro não aparece, porque a divisão é exata.",
  },
  {
    id: "limite-do-laco",
    titulo: "O último elemento que ficou de fora",
    modulo: "representar",
    dificuldade: "fácil",
    objetivos: ["OA4", "OA9"],
    enunciado:
      "O programa soma as quatro notas do vetor, mas mostra 21 em vez de 34. Descubra qual limite do laço está errado e corrija.",
    contexto:
      "O relatório de vendas soma os totais da semana, mas o sábado e o domingo nunca entram na conta.",
    programa: programaLimite,
    linhaSuspeita: 12,
    trechoSuspeito: "para i de 0 ate 2 faca",
    causas: causas("limite"),
    causaCorreta: "limite",
    dicas: [
      "Some as notas do vetor à mão e compare com o valor mostrado.",
      "Um vetor de tamanho 4 tem posições de 0 a 3.",
      "O para precisa ir até 3 para incluir a última posição.",
    ],
    casos: [{ id: "fixo", descricao: "Vetor 4, 7, 10 e 13", entrada: {}, saidaEsperada: "34" }],
    casoRevelador: "fixo",
    correcao: correcaoLimite,
    explicacao:
      "O laço para antes do último índice: i vai só até 2, e notas[3] fica de fora. A soma fica 4 + 7 + 10 = 21. A correção troca ate 2 por ate 3, que cobre todas as posições do vetor.",
  },
  {
    id: "ou-no-lugar-de-e",
    titulo: "O filtro que deixa todo mundo passar",
    modulo: "representar",
    dificuldade: "intermediário",
    objetivos: ["OA5", "OA7"],
    enunciado:
      "O programa deveria dizer se um número está entre 10 e 20. Com 5 ele responde dentro. Descubra qual operador lógico está errado e corrija.",
    contexto:
      "Uma catraca aceita só quem tem entre 10 e 20 pontos no cartão. Com o operador trocado, a catraca libera qualquer cartão.",
    programa: programaLogica,
    linhaSuspeita: 6,
    trechoSuspeito: 'se n >= 10 ou n <= 20 entao',
    causaCorreta: "logica",
    causas: causas("logica"),
    dicas: [
      "Execute com 5 e veja a resposta: ela deveria ser fora.",
      "Um número que é maior ou igual a 10, ou menor ou igual a 20, nunca cai no senao.",
      "Para estar nas duas condições ao mesmo tempo, a condição precisa usar e.",
    ],
    casos: [
      { id: "n5", descricao: "5 (fora do intervalo)", entrada: { n: 5 }, saidaEsperada: "fora" },
      { id: "n15", descricao: "15 (dentro do intervalo)", entrada: { n: 15 }, saidaEsperada: "dentro" },
    ],
    casoRevelador: "n5",
    correcao: correcaoLogica,
    explicacao:
      "Com ou, basta uma das condições ser verdadeira. Todo número é maior ou igual a 10 ou menor ou igual a 20, então a resposta é sempre dentro. Com e, as duas condições precisam valer ao mesmo tempo. O caso 15 acerta com o programa quebrado, por isso o caso revelador é o 5.",
  },
];
