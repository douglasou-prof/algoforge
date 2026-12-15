# @algoforge/web

Aplicação web do AlgoForge. O pacote reúne o interpretador de pseudocódigo com geração de trace, a interface de predição do desafio e o laboratório livre.

Versão publicada: https://algoforge-six.vercel.app

## Comandos

```bash
pnpm install
pnpm dev         # servidor de desenvolvimento em http://localhost:5173
pnpm build       # build de produção em dist/
pnpm preview     # serve o build em http://localhost:4173
pnpm test        # 36 testes: interpretador, traces dourados e interface
pnpm typecheck
pnpm run:alg examples/soma.alg n=5
pnpm capturar    # capturas de tela com o Chromium do sistema
```

## Telas

O desafio pede que o estudante preveja a saída de três casos antes de executar. Depois da conferência, cada linha do programa pode ser percorrida com o painel de memória, a condição do laço e a saída parcial. O laboratório permite editar qualquer programa, informar entradas e ver o mesmo passo a passo. As setas esquerda e direita navegam pelos passos, Home volta ao início e End vai ao fim.

![Tela do desafio](../../capturas/desafio-conferido.png)

## Interpretador

O interpretador lê um subconjunto de pseudocódigo em português, executa passo a passo e devolve uma lista de eventos. Cada atribuição, condição, saída e leitura gera um evento com a linha, a coluna e o valor de todas as variáveis. O limite padrão é de 10.000 passos, e o modo de erro nunca lança exceção para o chamador: o resultado traz `status` e `error`. Variável declarada sem valor inicial fica indefinida, e usá-la antes da primeira atribuição gera erro `variavel`, o que sustenta o bug de acumulador não inicializado no modo de depuração.

```ts
import { run } from "./src/lib/interpreter";

const result = run(`
algoritmo soma
var
  n: inteiro
  soma: inteiro
inicio
  n <- 3
  soma <- n * (n + 1) div 2
  escreva(soma)
fim
`);

console.log(result.output); // ["6"]
```

## Linguagem

| Elemento | Sintaxe |
|---|---|
| Programa | `algoritmo nome` `var` declarações `inicio` comandos `fim` |
| Tipos | `inteiro`, `real`, `texto`, `logico`, `vetor[N] de tipo` |
| Atribuição | `x <- expressão` |
| Condicional | `se cond entao ... senao ... fimse` |
| Repetição | `enquanto cond faca ... fimenquanto`, `para i de 1 ate 10 passo 2 faca ... fimpara` |
| Entrada e saída | `leia(x)`, `escreva(expressão)` |
| Operadores | `+ - * / div mod`, `= <> < <= > >=`, `e ou nao` |

Palavras-chave não diferenciam maiúsculas de minúsculas. Identificadores diferenciam. Ponto e vírgula é opcional, o que permite programas separados por linha. Comentários começam com `//`.

## Trace

O resultado tem `events`, `output` e `status`. Os eventos são `passo`, `saida`, `erro` e `fim`. O `passo` traz `variaveis` com valores tipados (`{ tipo, valor }`) e, quando o comando é uma condição, `condicao` com a expressão e o resultado. Os traces dourados ficam em `tests/golden` e são gerados por `pnpm golden`.

## Estrutura

```
src/lib/interpreter/
  tokenizer.ts   // léxico
  parser.ts      // sintaxe
  evaluator.ts   // execução e trace
  index.ts       // API pública
src/lib/trace.ts // leitura do trace pela interface
src/content/     // desafios embutidos
src/ui/          // telas React, player e estilos
tests/
  interpreter.test.ts
  golden.test.ts
  ui.test.tsx
  golden/*.json
```

## Limitações atuais

Não há subprogramas, registros, matrizes nem entrada interativa. A gramática não aceita nomes de programa que sejam palavras reservadas, como `vetor` ou `real`. O módulo de ordenação ainda não existe: ele será um motor separado, que reaproveita o formato de trace. A interface ainda não salva progresso, não tem editor com destaque de sintaxe e não implementa os modos de montagem por blocos e caça aos bugs.
