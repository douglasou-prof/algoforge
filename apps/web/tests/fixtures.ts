export const SOMA = `
algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  n <- 5
  i <- 1
  soma <- 0
  enquanto i <= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;

export const VETOR = `
algoritmo maior
var
  v: vetor[4] de inteiro
  i: inteiro
  maior: inteiro
inicio
  v[0] <- 3
  v[1] <- 9
  v[2] <- 4
  v[3] <- 7
  maior <- v[0]
  para i de 1 ate 3 faca
    se v[i] > maior entao
      maior <- v[i]
    fimse
  fimpara
  escreva(maior)
fim
`;
