# AlgoForge: especificação técnica do MVP

O MVP é uma aplicação web de página única que entrega a trilha de oito desafios para o 1º ano do técnico integrado, com interpretador próprio de pseudocódigo em português, painel de predição e protocolo de depuração. O escopo exclui contas individuais de estudantes, editor visual de desafios, integração com IA e aplicativo móvel nativo. O professor entra com código de turma e PIN, e o estudante usa apelido.

A decisão central é executar o pseudocódigo em um interpretador determinístico dentro de um Web Worker, nunca com `eval` ou `Function`. O programa do aluno é transformado em AST e avaliado passo a passo, e cada passo gera um evento de trace. A interface só consome eventos; ela não executa código. Isso permite replay, comparação com a previsão do aluno e limite de execução sem travar a aba.

## Arquitetura

![Arquitetura do MVP: interface, estado, editor, painel de predição, Web Worker com o interpretador e IndexedDB](/home/ubuntu/algoforge/arquitetura.png)

| Camada | Escolha | Motivo |
|---|---|---|
| Interface | React 19 + TypeScript + Vite | Ecossistema maduro, build rápido, tipagem do modelo de trace |
| Estado | Zustand com slices por desafio | Menos cerimônia que Redux, suficiente para uma sessão |
| Editor | CodeMirror 6 com modo próprio | Leve, acessível por teclado, extensível para realce de linha |
| Blocos | dnd-kit com alternativa por botões | Arrastar não pode ser o único caminho de entrada |
| Validação | Zod no cliente e no build | Mesmo schema para conteúdo e runtime |
| Testes | Vitest, Testing Library e Playwright | Unidade do interpretador, componentes e fluxo ponta a ponta |
| Estilo | CSS Modules e tokens | Sem dependência de framework visual grande |
| Pacote | pnpm | Instalação rápida e lockfile único |
| API | Vercel Functions em Node | Sincronização e painel sem servidor dedicado |
| Banco | Postgres no Neon, via Drizzle | Turmas, progresso e eventos pseudônimos |

O estado da sessão guarda o programa atual, o trace, as previsões, as dicas usadas e o progresso. O log de eventos fica no IndexedDB e pode ser exportado em CSV ou convertido em statements xAPI. Sem código de turma, nada sai do navegador; com turma, apenas apelido, progresso e eventos pseudônimos são sincronizados com a API.

## A linguagem e o interpretador

O subconjunto cobre o que a unidade de lógica do 1º ano trabalha: variáveis tipadas, atribuição, entrada e saída, condicionais, laços `enquanto` e `para`, vetores de uma dimensão, operadores aritméticos, relacionais e lógicos.

```ebnf
programa     := "algoritmo" IDENT "var" declaracao* "inicio" comando* "fim"
declaracao   := IDENT ":" tipo ("<-" expressao)? ";"
tipo         := "inteiro" | "real" | "texto" | "logico" | "vetor" "[" INT "]" "de" tipo
comando      := atribuicao | se | enquanto | para | escreva | leia
se           := "se" expressao "entao" comando* ("senao" comando*)? "fimse"
enquanto     := "enquanto" expressao "faca" comando* "fimenquanto"
para         := "para" IDENT "de" expressao "ate" expressao ("passo" expressao)?
                "faca" comando* "fimpara"
atribuicao   := IDENT ("[" expressao "]")? "<-" expressao ";"
escreva      := "escreva" "(" expressao ")" ";"
leia         := "leia" "(" IDENT ")" ";"
```

A precedência segue a convenção das linguagens de ensino: `ou` < `e` < comparações < soma e subtração < multiplicação, divisão, `div` e `mod` < unário `nao` e `-`. A gramática é documentada na ajuda do editor, porque ambiguidade de precedência é fonte previsível de erro do aluno.

Variável declarada sem valor inicial fica indefinida, e o primeiro uso antes da atribuição gera erro `variavel` com a mensagem "usada antes de receber valor". A escolha difere do zero automático de linguagens como Python e C, mas é intencional: ela transforma o acumulador não inicializado em erro visível, em vez de resultado silenciosamente errado, e sustenta o modo Caça aos Bugs. A mensagem de erro explica a consequência e oferece uma correção de uma linha, e o painel de variáveis marca o valor como indefinido até a primeira atribuição.

Cada execução devolve uma lista de eventos:

```ts
type Valor =
  | { tipo: "inteiro"; valor: number }
  | { tipo: "real"; valor: number }
  | { tipo: "texto"; valor: string }
  | { tipo: "logico"; valor: boolean }
  | { tipo: "vetor"; valor: Valor[] };

type ErroClasse = "sintaxe" | "tipo" | "divisao_por_zero" | "indice" | "limite_passos";

type TraceEvent =
  | { tipo: "passo"; indice: number; linha: number; coluna: number;
      variaveis: Record<string, Valor>; condicao?: { expressao: string; valor: boolean } }
  | { tipo: "saida"; indice: number; linha: number; valor: string }
  | { tipo: "erro"; indice: number; linha: number; classe: ErroClasse; mensagem: string }
  | { tipo: "fim"; indice: number; motivo: "ok" | "limite_passos" | "erro" };
```

As garantias do interpretador são quatro. A execução é determinística: mesmo programa e mesmas entradas produzem o mesmo trace. O limite é de 10.000 passos e 2 segundos de relógio por execução. O Worker é reiniciado a cada submissão, o que evita estado residual. O interpretador nunca avalia código arbitrário, só o AST produzido pelo parser.

O modo depuração reaproveita o mesmo motor: o programa com bug é executado com uma entrada de teste, e o trace é comparado com o trace de referência gerado pela solução correta. A primeira divergência vira a evidência que o aluno precisa explicar antes de corrigir.

## Modelo de conteúdo

Cada desafio é um arquivo JSON validado por schema, com versão, objetivos, modo, testes, dicas e metadados. O schema está em `schema-desafio.json` e o exemplo preenchido em `desafio-exemplo.json`. Os modos são `construir`, `parsons`, `depurar` e `ordenar`, e o schema exige campos específicos de cada um.

| Campo | Função | Exemplo |
|---|---|---|
| `id`, `titulo` | Identificação estável e nome exibido | `loop-soma-1` |
| `modulo`, `objetivos` | Amarra o desafio ao OA correspondente | `representar`, `OA2` |
| `modo` | Define a interface e a validação | `construir` |
| `esqueleto` | Programa parcial com `{{COMPLETAR}}` | Laço com acumulador |
| `programaComBug`, `bugs` | Defeito injetado e metadados da linha | Acumulador não inicializado |
| `parsons.linhas` | Linhas corretas e distratores | Ordem embaralhada |
| `ordenacao` | Algoritmo e vetor inicial | Bubble com 6 elementos |
| `testes` | Entradas, saída esperada e visibilidade | Caso base e caso-limite |
| `dicas` | Três níveis de apoio | Conceitual, estrutural, linha |
| `metadados` | Autor, licença, versão e idioma | CC BY-NC-SA 4.0 |

O build valida cada arquivo contra o schema e executa a solução de referência para gerar o trace esperado. Um desafio sem trace válido não entra no pacote. Essa checagem automatizada é o que impede o conteúdo de apodrecer quando o interpretador muda.

## O ciclo do desafio

![Fluxo de estados de um desafio: apresentação, representação, predição, execução, conferência, explicação, transferência e conclusão](/home/ubuntu/algoforge/fluxo.png)

O aluno começa pelo enunciado e pelo objetivo, monta ou completa o programa e entra na predição. A tabela de teste de mesa tem uma linha por passo e uma coluna por variável, mais a coluna da condição avaliada. Ele preenche o que espera antes de clicar em "conferir". O sistema executa um passo, compara e destaca a primeira divergência, nomeando a variável e o conceito envolvido.

A comparação é exata para inteiro, texto e lógico, e usa tolerância de 1e-6 para real. Campo vazio conta como erro. O aluno pode navegar para um passo anterior sem refazer os seguintes.

A previsão é o coração do desenho. Um painel que só mostra valores transforma o teste de mesa em vídeo, e a pesquisa mostra que assistir a visualizações não supera material convencional [1]. A comparação entre o previsto e o real é o que obriga o aluno a construir o modelo mental.

O apoio é escalonado. A dica de nível 1 explica o conceito, a de nível 2 aponta a estrutura e a de nível 3 mostra a linha. Usar o nível 3 marca o desafio como "com apoio", que não conta para o critério de domínio. O registro de dicas também alimenta o painel do professor.

Na depuração, o aluno não clica na linha suspeita e pronto. Ele registra o valor esperado, o valor observado e uma hipótese antes de testar, classifica o defeito em uma das seis categorias e só então corrige. A correção é validada pelo banco de testes, incluindo os casos-limite não exibidos antes da submissão.

Na ordenação, o aluno prevê a próxima troca antes de vê-la. O sistema registra comparações e trocas e compara com o trace de referência. A justificativa final pede os dados coletados, não uma definição decorada de complexidade.

## Telas

| Rota | Público | Conteúdo principal |
|---|---|---|
| `/` | Estudante | Trilha com oito desafios, progresso e critérios |
| `/desafio/:id` | Estudante | Enunciado, editor, tabela de predição, dicas e trace |
| `/desafio/:id/transferencia` | Estudante | Problema novo sem dica, com uma única tentativa de ajuda |
| `/professor` | Professor | Entrada com código de turma e visão geral |
| `/professor/turma/:codigo` | Professor | Progresso por objetivo, pontos de travamento e exportação |
| `/editor` | Professor autor | Edição de JSON com validação e pré-visualização (v1.5) |

A tela de desafio usa três colunas em desktop e uma coluna com abas em tablet e celular. A tabela de predição é o elemento central, não o editor. O editor fica à esquerda, o trace à direita e as dicas em um painel inferior que não cobre o código.

## Professor, turma e dados

O professor cria uma turma e recebe um código de seis caracteres e um PIN. O estudante entra com apelido e código, sem e-mail e sem senha. O painel mostra o progresso por objetivo (OA1 a OA13), a taxa de acerto na predição, o uso de dicas por nível e os desafios em que a turma trava. A exportação em CSV traz apenas apelidos e identificadores pseudônimos.

Os eventos seguem o padrão xAPI, para que o mesmo registro funcione em um LRS ou no Moodle no futuro [3]. No MVP, eles ficam no IndexedDB e são exportados; o envio para um LRS depende de um endpoint configurado e de um proxy serverless, porque credencial de LRS não pode ficar no cliente.

| Evento | Verbo | Resultado ou extensão |
|---|---|---|
| Desafio aberto | `initialized` | `context.contextActivities.grouping` com o módulo |
| Predição enviada | `attempted` | `result.success` e `extensions.passo` |
| Dica pedida | verbo próprio `requested-hint` | `extensions.nivel` (1 a 3) |
| Bug classificado | verbo próprio `classified-bug` | `extensions.categoria` |
| Desafio concluído | `completed` | `result.success`, `result.score.scaled` e duração |

### API mínima

O modo turma exige um backend pequeno. Ele existe só para compartilhar progresso entre dispositivos; a execução do pseudocódigo continua toda no navegador.

| Método e rota | Função | Proteção |
|---|---|---|
| `GET /api/status` | Informa se o modo turma está configurado | Pública |
| `POST /api/turmas` | Cria turma, gera código de 6 caracteres e PIN de 6 dígitos | Limite de 10 turmas por IP por hora |
| `POST /api/turmas/:codigo/entrar` | Valida código e apelido e devolve token pseudônimo | Limite de 30 tentativas por IP e turma a cada 10 minutos |
| `POST /api/turmas/:codigo/sessao` | Valida o PIN e abre a sessão do professor | Limite de 8 tentativas por IP e turma a cada 10 minutos |
| `DELETE /api/turmas/:codigo/sessao` | Encerra a sessão do professor | Cookie de sessão |
| `PUT /api/progresso` | Grava o progresso do estudante | Token Bearer e origem da requisição |
| `GET /api/turmas/:codigo/painel` | Devolve o progresso agregado | Cookie de sessão do professor |
| `GET /api/turmas/:codigo/export` | Exporta CSV separado por ponto e vírgula | Cookie de sessão do professor |
| `DELETE /api/turmas/:codigo` | Exclui a turma e todos os registros | Cookie de sessão e origem da requisição |

O PIN é armazenado com hash scrypt e sal aleatório, nunca em texto puro. A sessão do professor usa cookie `httpOnly`, `SameSite=Strict`, assinado com HMAC-SHA256, com duas horas de validade e caminho restrito à turma. O estudante recebe um token de 32 bytes; o servidor guarda apenas o SHA-256 desse token, que também define o caminho do registro. Pedidos que mudam dados conferem o cabeçalho `Origin`.

A implementação atual usa funções da Vercel em `apps/web/api` e um armazenamento Blob privado (`BLOB_READ_WRITE_TOKEN`), com alternativa em arquivo local (`.data/`) para desenvolvimento e testes. Os registros ficam em `algoforge/turmas/:codigo/meta.json` e `algoforge/turmas/:codigo/estudantes/:id.json`. O painel deduplica apelidos e mantém o envio mais recente. O envio do progresso é idempotente: o navegador gera um número de versão por mudança e guarda a última versão pendente no `localStorage`; o servidor grava `versaoProgresso` e ignora versões iguais ou menores, então reenvios e pedidos atrasados não sobrescrevem dados mais novos (clientes sem versão continuam aceitos). Sem internet, a interface mostra "sem internet, progresso guardado" e a tela da turma funciona a partir do armazenamento local; as novas tentativas usam espera de 5, 10, 20 e 30 segundos, e o evento `online` do navegador dispara o envio na hora. O limite de taxa fica num contador no Blob privado (`algoforge/limites/`, nome em HMAC) e vale para todas as instâncias: leitura e gravação usam o ETag do arquivo com nova tentativa em caso de disputa; se o Blob falhar, volta ao limite em memória. A atualização automática usa polling de 5 segundos no navegador (pausada quando a aba está oculta e retomada ao ficar visível), sem SSE; em caso de falha, o painel mantém o último estado e avisa o professor.

| Tabela | Campos principais | Retenção |
|---|---|---|
| `turmas` | código, hash do PIN, criada em | 12 meses |
| `estudantes` | id pseudônimo, apelido, turma | 12 meses |
| `progresso` | estudante, desafio, status, precisão, dicas | 12 meses |
| `eventos` | estudante, verbo, extensões, timestamp | 6 meses |

## Acessibilidade

A meta é WCAG 2.2 nível AA, verificada no protótipo e não no fim. O fluxo completo precisa funcionar só com teclado: tabulação visível, atalhos documentados e ordem de foco previsível. A tabela de predição usa marcação de tabela de verdade, com cabeçalhos associados, e o passo atual é anunciado por região `aria-live`.

Nenhuma informação depende só de cor: divergência usa ícone, texto e realce. O contraste mínimo é 4,5:1, o zoom de 200% não quebra o layout e a preferência por movimento reduzido desliga as animações. O modo blocos tem alternativa por lista, com botões "mover para cima" e "mover para baixo", porque arrastar é inacessível para parte dos estudantes.

## Empacotamento e interoperabilidade

Cada módulo é exportado como pacote SCORM 2004 4ª edição, com `imsmanifest.xml`, título, descrição, tempo típico e critério de conclusão. A nota é a proporção de desafios concluídos sem apoio. O Moodle reporta conclusão e nota sem plugin adicional.

Os metadados seguem o padrão IEEE 1484.12.1 (LOM): título, descrição, palavras-chave, idioma `pt-BR`, tipo de recurso, papel do usuário final, contexto, dificuldade, tempo típico de aprendizagem e licença [2]. A licença padrão é CC BY-NC-SA 4.0, o que permite reuso por escolas com atribuição e sem uso comercial.

## Testes e critérios de aceitação

O interpretador é testado com arquivos de trace dourados: para cada programa de referência, o teste compara a saída passo a passo. Parser, precedência, vetores, limites de laço e mensagens de erro têm casos próprios. O schema é testado com exemplos válidos e inválidos. Os componentes têm testes de teclado e de leitor de tela, e o fluxo completo roda em Playwright.

Critérios de aceitação do MVP:

1. Um programa de referência gera trace idêntico ao arquivo dourado, e um laço infinito para em 10.000 passos com a mensagem "limite de passos", sem travar a aba.
2. Uma previsão errada destaca a variável divergente, o passo e o conceito envolvido.
3. As três dicas funcionam, e o uso da terceira marca o desafio como "com apoio".
4. O modo depuração exige classificação e hipótese antes de liberar a correção, e valida a correção pelos testes.
5. A ordenação confere comparações e trocas com o trace de referência e permite prever a próxima troca.
6. O fluxo completo de um desafio funciona só com teclado, sem violação crítica no axe.
7. O professor entra com código de turma e PIN, vê progresso por objetivo e exporta CSV sem dados pessoais.
8. O pacote SCORM importa no Moodle e reporta conclusão e nota.
9. O passo é processado em menos de 100 ms e a animação mantém 60 quadros por segundo em um notebook escolar.
10. Nenhum dado pessoal além de apelido é coletado, e a exclusão da turma remove os registros.

## Publicação e operação

O repositório é privado na conta `douglasou-prof`, com CI no GitHub Actions para lint, testes, build e validação de conteúdo. Cada push na branch `main` publica na Vercel no time Speed; pull requests geram preview. As variáveis de ambiente ficam na Vercel e no repositório, nunca no código.

| Variável | Uso | Obrigatória |
|---|---|---|
| `VITE_APP_ENV` | Distingue preview e produção | Sim |
| `DATABASE_URL` | Conexão com o Postgres do Neon | Sim |
| `SESSION_SECRET` | Assinatura do token do estudante | Sim |
| `VITE_LRS_ENDPOINT` | Endpoint do LRS, quando houver | Não |
| `LRS_PROXY_TOKEN` | Token do proxy serverless | Não |

A estrutura de pastas separa interpretador, conteúdo e interface para que o motor possa ser testado sem React:

```
algoforge/
  apps/web/src/
    features/challenge/
    features/editor/
    features/trace/
    features/dashboard/
    lib/interpreter/
    lib/schema/
    lib/analytics/
    content/desafios/
  packages/schema/
  e2e/
  docs/
```

Para rodar localmente, basta Node 22, pnpm e uma instância Postgres (Docker ou Neon):

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # unidade e componentes
pnpm build      # build de produção
```

## Fases de construção

| Fase | Entrega | Critério de saída | Duração estimada |
|---|---|---|---|
| F0 | Repositório, CI, tokens visuais e schema | Pipeline verde com schema validado | 1 semana |
| F1 | Parser, interpretador e trace | 20 programas de referência com trace dourado | 2 semanas |
| F2 | Desafio de construção com predição e dicas | Desafios 1 a 4 jogáveis | 2 semanas |
| F3 | Depuração e ordenação | Desafios 5 a 8 jogáveis | 2 semanas |
| F4 | Modo professor, analytics e SCORM | Painel e pacote funcionando | 2 semanas |
| F5 | Acessibilidade, piloto e ajustes | Critérios de aceitação atendidos | 2 semanas |

As durações pressupõem uma pessoa desenvolvedora em tempo integral e apoio de conteúdo em meio período. O caminho crítico é o conteúdo: cada desafio exige enunciado, testes, solução de referência e dicas, e o custo de produção de conteúdo é maior do que o de interface.

Estado da implementação em dezembro de 2026: a F1 está funcional, com 30 testes de unidade, dois traces dourados e uma CLI que aceita entradas nomeadas; a meta de 20 programas de referência ainda não foi atingida. A F2 tem um protótipo do desafio 1, com tabela de predição, dicas progressivas, painel de memória e laboratório livre. A F2 tem um catálogo com 10 desafios de predição, com resultado guardado por desafio, e a meta de 20 traces dourados foi cumprida: 25 casos de teste do catálogo mais 2 traces de referência, conferidos contra arquivos JSON em `tests/golden`. A F3 tem oito defeitos de lógica (acumulador não inicializado, condição invertida, índice fora do vetor, laço sem incremento, troca sem variável auxiliar, divisão inteira na média, laço que para antes da última posição e `ou` no lugar de `e`): o estudante executa o programa quebrado, marca a linha, escolhe a causa entre oito alternativas e corrige no editor, e a correção só é aprovada quando todos os casos de teste passam. O conteúdo é validado por testes que conferem a linha marcada, a correção de referência e o caso que revela cada defeito. A F4 tem persistência local no navegador (`localStorage`, chave `algoforge:progresso:v1`), com rascunho e dicas do desafio, diagnósticos e correções do caça aos bugs, contagem de execuções do laboratório e sincronização entre abas. A tela "Meu progresso" mostra a barra de atividades, guarda apelido e código de turma, exporta a ficha JSON (`algoforge-ficha`, versão 1) e apaga o progresso em duas etapas. O painel do professor importa várias fichas, valida o formato, mantém a versão mais recente por estudante e turma, oferece fichas de demonstração, filtro por turma, indicadores, taxa de resolução por bug, tabela de estudantes e exportação CSV separada por ponto e vírgula. O total é de 190 testes, incluindo o crédito de autoria do OVA. A F4.1 implementa o modo turma online: criação de turma com código e PIN, entrada do estudante com apelido, envio automático do progresso, painel do professor com sessão por cookie, exportação CSV e encerramento da turma. A API roda em funções da Vercel sobre um Blob privado, com armazenamento em arquivo no desenvolvimento; o painel offline por fichas JSON continua disponível como alternativa. A fila offline com idempotência está implementada;  e a ficha não coleta nome completo, e-mail nem identificador de dispositivo. O editor tem destaque de sintaxe próprio, sobre as regras do tokenizador (uma camada somente leitura atrás de um `textarea` nativo, o que mantém cursor, seleção, leitura por leitor de tela e uso sem JavaScript extra), com Tab de dois espaços e Enter que copia o recuo. A montagem por blocos do laboratório insere modelos de variável, leitura, escrita, decisão e laços na linha do cursor, já indentados, e seleciona o nome a trocar. O montador de blocos monta o programa como uma árvore (Ler, Escrever, Atribuir, Se/senão, Enquanto e Para) com blocos aninháveis: as setas movem um bloco para cima e para baixo, arrastar leva um bloco para outro ponto (sobre um bloco com corpo ele entra como primeiro filho), e o código gerado aparece destacado para ser levado ao editor. A árvore é uma função pura (`src/lib/blocos.ts`) testada à parte da tela, e a montagem fica guardada em `algoforge:blocos:v1`. O fluxograma do montador desenha cada bloco como caixa, envolve laços e decisões em molduras tracejadas (com os ramos "verdadeiro" e "falso"), usa setas ortogonais com barra de junção nas decisões e mostra o retorno "repete" e a saída "falso" dos laços. O layout é uma função pura em `src/lib/fluxograma.ts`, testada sem tela (coordenadas dentro do desenho, corpo dentro da moldura, ramos que não se sobrepõem). Ainda faltam o destaque da linha em execução no fluxograma e o pacote SCORM.  A interface roda sobre o interpretador no fio principal; a execução em Web Worker e o limite de tempo por relógio entram junto com o editor definitivo.

## Riscos técnicos

| Risco | Efeito | Mitigação |
|---|---|---|
| Erro no interpretador | Trace errado ensina errado | Testes dourados e revisão de conteúdo no CI |
| Aluno preso em laço infinito | Interface travada | Worker, limite de passos e mensagem específica |
| Arrastar inacessível | Exclusão de estudantes | Alternativa por lista e teclado |
| Ambiguidade da gramática | Erros de precedência mal explicados | Gramática documentada e mensagens de erro didáticas |
| Conteúdo desatualizado | Desafio quebrado após mudança | Validação de schema e trace no build |
| Dados de menores | Risco de LGPD | Apelido, código de turma, retenção curta e exclusão |
| Backend e banco ampliam a superfície de ataque | Vazamento de dados de menores | Pseudônimos, acesso mínimo, rate limit e exclusão por PIN |

O que fica para depois do piloto: editor visual de desafios para professores, integração LTI 1.3, envio direto a LRS, dicas geradas por IA com revisão humana e o modo colaborativo que sustenta o OA13.

## Referências

[1]: https://www.sciencedirect.com/science/article/pii/S1045926X02902375 "A Meta-Study of Algorithm Visualization Effectiveness"
[2]: https://standards.ieee.org/standard/1484_12_1-2020.html "IEEE 1484.12.1-2020 Learning Object Metadata"
[3]: https://adlnet.gov/projects/xapi/ "ADL Experience API"
