# @algoforge/web

Aplicação web do AlgoForge. O pacote reúne o interpretador de pseudocódigo com geração de trace, a interface de predição do desafio e o laboratório livre.

Versão publicada: https://ova-41-algoforge.vercel.app

## Comandos

```bash
pnpm install
pnpm dev         # servidor de desenvolvimento em http://localhost:5173
pnpm build       # build de produção em dist/
pnpm preview     # serve o build em http://localhost:4173
pnpm test        # testes: interpretador, conteúdo dos bugs, progresso, fichas, painel, API de turmas, traces dourados e interface
pnpm typecheck
pnpm run:alg examples/soma.alg n=5
pnpm capturar    # capturas de tela com o Chromium do sistema
pnpm capturar:bugs  # capturas do modo caça aos bugs
pnpm capturar:progresso  # capturas do progresso e do painel do professor
pnpm capturar:turma      # capturas do modo turma (precisa do servidor local)
```

## Telas

O desafio pede que o estudante preveja a saída de três casos antes de executar. Depois da conferência, cada linha do programa pode ser percorrida com o painel de memória, a condição do laço e a saída parcial. O modo caça aos bugs apresenta quatro programas defeituosos: o estudante executa, clica na linha suspeita, escolhe a causa e corrige no editor, com a correção validada por casos de teste. O laboratório permite editar qualquer programa, informar entradas e ver o mesmo passo a passo. As setas esquerda e direita navegam pelos passos, Home volta ao início e End vai ao fim. O rodapé traz o bloco "Sobre o OVA" com a autoria (Douglas Barbosa Sousa, IFPR Campus Assis Chateaubriand) e o link do repositório. O progresso fica no `localStorage` do navegador: a tela "Meu progresso" mostra as atividades concluídas, guarda apelido e turma e exporta uma ficha JSON; o painel "Professor" importa essas fichas, filtra por turma, calcula indicadores e exporta CSV. Na aba "Turma", o estudante entra com o código de 6 caracteres e um apelido, e o progresso é enviado sozinho para o painel online do professor. A aba "Professor" cria a turma, mostra o PIN uma única vez, carrega o painel e permite baixar CSV ou encerrar a turma.

![Tela do desafio](../../capturas/desafio-conferido.png)

![Diagnóstico no modo caça aos bugs](../../capturas/bugs-diagnostico.png)

![Painel do professor](../../capturas/professor-importado.png)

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
src/lib/progresso.ts // progresso local, fichas JSON, agregação da turma e CSV
src/lib/turma.ts // cliente da API de turmas (entrar, sincronizar, painel, CSV)
src/ui/Turma.tsx // entrada e status do estudante na turma
src/ui/ProfessorOnline.tsx // criação da turma, login por PIN e painel online
api/ // funções da Vercel: turmas, progresso, painel, exportação e status
  _lib/ // roteador, armazenamento (Blob ou arquivo), PIN/tokens, HTTP
src/content/     // desafios embutidos
src/ui/          // telas React, player e estilos
tests/
  interpreter.test.ts
  golden.test.ts
  ui.test.tsx
  bugs.test.tsx
  progresso.test.ts
  progresso-ui.test.tsx
  professor.test.tsx
  turma-api.test.ts
  turma-ui.test.tsx
  golden/*.json
```

## Limitações atuais

Não há subprogramas, registros, matrizes nem entrada interativa. A gramática não aceita nomes de programa que sejam palavras reservadas, como `vetor` ou `real`. O módulo de ordenação ainda não existe: ele será um motor separado, que reaproveita o formato de trace. A interface salva o progresso no navegador e, quando o modo turma está configurado, envia uma cópia para o servidor. O armazenamento de produção é um Blob privado da Vercel (`BLOB_READ_WRITE_TOKEN`), com alternativa em arquivo (`.data/`) no desenvolvimento. O painel se atualiza sozinho a cada 5 segundos (polling, sem SSE), pode ser pausado e mantém o último estado quando a conexão cai; o estudante tem fila offline com versões: cada mudança fica guardada no `localStorage` (`algoforge:turma:v1`, campo `pendente`) até o servidor confirmar, novas tentativas usam espera crescente e o servidor ignora versões repetidas ou atrasadas (`versaoProgresso`). O limite de tentativas fica no Blob (`algoforge/limites/`, HMAC do IP e do código, leitura e gravação com ETag) e vale em todas as instâncias, com volta para a memória se o Blob falhar. Também faltam editor com destaque de sintaxe, montagem por blocos e pacote SCORM; o modo caça aos bugs cobre quatro defeitos clássicos e ainda não registra hipótese e categoria antes da correção.
