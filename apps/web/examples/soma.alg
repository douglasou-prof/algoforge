// Soma de 1 até N com acumulador.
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
