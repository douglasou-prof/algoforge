# AlgoForge

Fábrica de lógica e depuração: um objeto virtual de aprendizagem para o 1º ano dos cursos técnicos integrados em Informática. O estudante prevê o resultado de um algoritmo, executa o programa e acompanha, passo a passo, o valor de cada variável.

**Site publicado:** https://ova-41-algoforge.vercel.app

**Repositório:** https://github.com/douglasou-prof/ova-41-algoforge

## Sobre o OVA

| | |
|---|---|
| Número | OVA 41 |
| Título | AlgoForge — Fábrica de Lógica e Depuração |
| Autoria | Douglas Barbosa Sousa, Docente EBTT |
| Instituição | Instituto Federal do Paraná (IFPR), Campus Assis Chateaubriand |
| Disciplina | Algoritmos e Lógica de Programação |
| Categoria | Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA) |
| Ano | 2026 |
| Licença do conteúdo | Creative Commons CC BY-NC-SA 4.0 |
| Licença do código | MIT |

O mesmo crédito aparece no próprio aplicativo, no rodapé ("Sobre o OVA") e no cabeçalho, como nos demais OVAs do portal.

## Estado do projeto

O parecer e a especificação estão concluídos. O MVP está em construção:

| Fase | Entrega | Situação |
|---|---|---|
| F0 | Parecer, objetivos de aprendizagem e especificação técnica | concluída |
| F1 | Interpretador de pseudocódigo com trace | concluída |
| F2 | Interface dos desafios de predição com tabela, passo a passo e catálogo | funcional com 10 desafios |
| F3 | Modo caça aos bugs | funcional com 8 defeitos |
| F4 | Persistência local, ficha do estudante e painel do professor | protótipo funcional (modo local, por fichas JSON) |
| F4.1 | Modo turma online com código e PIN, com painel que se atualiza sozinho | protótipo funcional em produção (API em funções da Vercel + Blob privado) |
| F5 | Acessibilidade, SCORM e publicação | publicado em produção (Vercel); acessibilidade e SCORM pendentes |

## Como rodar

```bash
cd apps/web
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # 190 testes
pnpm build
```

O interpretador também roda pela linha de comando:

```bash
pnpm run:alg examples/soma.alg n=5
```

## Modo turma em produção

Em produção, o modo turma só liga quando existem duas variáveis de ambiente no projeto da Vercel: `BLOB_READ_WRITE_TOKEN`, criada automaticamente ao conectar um Blob store privado (`algoforge-turmas`, região gru1), e `ALGOFORGE_SECRET`, uma string aleatória que assina a sessão do professor. Sem elas, `GET /api/status` responde `{"modo":"indisponivel"}` e a interface mostra o modo offline por fichas JSON.

Os contadores ficam em `algoforge/limites/` com nome em HMAC (não guardam IP nem código em claro). Arquivos de contadores já expirados podem ser apagados com `BLOB_READ_WRITE_TOKEN=... pnpm limpar:limites` (apaga o que tem mais de 2 horas).

As funções da API são módulos ES (o pacote usa `"type": "module"`), então os imports relativos em `apps/web/api` precisam da extensão `.js`, mesmo que o arquivo-fonte seja `.ts`. O `GET /api/ping` é uma função mínima, sem imports, para conferir se o runtime da Vercel está respondendo.

## O que já funciona

- Interpretador em TypeScript para um subconjunto de pseudocódigo em português, com tipos, condicionais, laços `enquanto` e `para`, vetores e operadores lógicos.
- Trace determinístico com linha, coluna, variáveis tipadas, condições avaliadas, saída e erros classificados.
- Catálogo com 10 desafios de predição (soma, contagem regressiva, fatorial, média real, par ou ímpar, inverter dígitos, contar pares, potência, tabuada e média de vetor), cada um com 2 ou 3 casos incluindo casos-limite, previsão antes da execução, dicas progressivas e lista lateral que marca os concluídos; o resultado de cada desafio fica guardado à parte.
- Traces dourados: os 25 programas e casos de teste do catálogo (mais os 2 traces de referência do interpretador) são conferidos contra arquivos JSON em `tests/golden`.
- Reprodução do trace com controle de velocidade, atalhos de teclado e destaque da linha executada.
- Modo caça aos bugs com oito defeitos de lógica (acumulador não inicializado, condição invertida, índice fora do vetor, laço sem incremento, troca sem variável auxiliar, divisão inteira na média, laço que para antes da última posição e `ou` no lugar de `e`): execução do programa quebrado, marcação da linha, escolha da causa entre oito alternativas e correção validada por casos de teste.
- Editor de código com destaque de sintaxe em tempo real (palavras-chave, tipos, operadores lógicos, textos, números e comentários), usado no laboratório e no caça aos bugs, com Tab de dois espaços, Enter que copia a recuo da linha e contador de linhas.
- Fluxograma visual no montador: caixas de ação, molduras tracejadas para laços e decisões (com os ramos "verdadeiro" e "falso"), setas ortogonais, retorno "repete" e saída "falso"; o desenho acompanha cada mudança nos blocos.
- Paleta de blocos que insere um modelo no cursor do editor, já indentado, com o nome a trocar selecionado.
- Montador de blocos no laboratório: o estudante encaixa Ler, Escrever, Atribuir, Se/senão, Enquanto e Para, aninha blocos dentro dos laços e decisões, muda de lugar com as setas ou arrastando e vê o código gerado com destaque; o botão "Usar no editor" leva o programa para o campo de código. A montagem fica salva no navegador e as variáveis usadas podem ser declaradas com um clique.
- Laboratório livre com entradas nomeadas e mensagens de erro na linha exata; programas e correções também aparecem com destaque no trace.
- Progresso salvo no próprio navegador: rascunho e dicas do desafio, diagnósticos e correções do caça aos bugs, execuções do laboratório, com restauração ao recarregar e sincronização entre abas.
- Tela "Meu progresso" com barra de atividades, identificação por apelido e código de turma, exportação da ficha em JSON e limpeza em duas etapas.
- Painel do professor sem servidor: importação de várias fichas JSON, fichas de demonstração, filtro por turma, indicadores da turma, taxa de resolução por bug, tabela de estudantes e exportação em CSV.
- Modo turma online: o professor cria uma turma e recebe código de 6 caracteres e PIN de 6 dígitos; o estudante entra só com código e apelido e o progresso sobe sozinho; o painel mostra a turma em tempo real, com CSV e encerramento da turma em duas etapas.

![Desafio com as previsões conferidas](capturas/desafio-conferido.png)

![Catálogo de desafios de predição](capturas/desafios-predicao.png)

![Lista do caça aos bugs com oito defeitos](capturas/caca-bugs-lista.png)

![Laboratório com paleta de blocos e código destacado](capturas/editor-blocos.png)

![Montador de blocos com código gerado](capturas/montador-blocos.png)

![Fluxograma gerado a partir dos blocos](capturas/fluxograma-blocos.png)

![Diagnóstico correto no modo caça aos bugs](capturas/bugs-diagnostico.png)

![Tela Meu progresso com a ficha do estudante](capturas/progresso-painel.png)

![Painel do professor com as fichas importadas](capturas/professor-importado.png)

![Painel online da turma](capturas/professor-online.png)

## Documentação

- [Parecer e objetivos de aprendizagem](parecer-algoforge.md)
- [Especificação técnica do MVP](especificacao-mvp-algoforge.md)
- [Schema JSON dos desafios](schema-desafio.json)
- [Desafio de exemplo](desafio-exemplo.json)

Diagramas: [arquitetura](arquitetura.png), [máquina de estados do desafio](fluxo.png) e [ciclo de aprendizagem](ciclo.png).

## Estrutura

```
apps/web/            aplicação React + interpretador
  src/lib/           interpretador e leitura do trace
  src/ui/            telas, player e estilos
  src/content/       desafios embutidos (predicao.ts, bugs.ts)
  tests/golden/      traces dourados em JSON
  tests/             testes unitários, traces dourados e interface
capturas/            capturas de tela do protótipo
parecer-algoforge.md
especificacao-mvp-algoforge.md
schema-desafio.json
```

## Limites da versão atual

O progresso também fica salvo no navegador, como cópia de segurança. O modo turma online usa funções da Vercel e um armazenamento Blob privado: o professor cria a turma, o estudante entra com código e apelido e o painel se atualiza sozinho a cada 5 segundos (e ao voltar para a aba), com botão para pausar e retomada automática quando a conexão cai. Quem cria a turma já entra no painel com sessão aberta, sem digitar o PIN de novo. O estudante tem uma fila offline: cada mudança de progresso recebe um número de versão, fica guardada no navegador até o servidor confirmar, é reenviada sozinha quando a internet volta e o servidor ignora reenvios e versões atrasadas. O painel offline por fichas JSON continua disponível para quando não houver turma ou internet.

O PIN do professor é guardado como hash (scrypt), a sessão usa cookie `httpOnly` assinado com validade de 2 horas e o estudante recebe um token pseudônimo; o servidor guarda apenas o hash desse token. O limite de tentativas de PIN (8 por 10 minutos), de entrada na turma (30 por 10 minutos) e de criação de turmas (10 por hora) fica num contador no Blob privado, então vale igual em todas as instâncias da Vercel; leitura e gravação usam a versão (ETag) do arquivo, com nova tentativa quando outra instância gravou primeiro. Se o armazenamento falhar, o limite volta a valer só em memória, sem bloquear quem está usando. A ficha e a turma não coletam nome completo, e-mail nem identificador de dispositivo.

## Próximos passos

1. Temas de desafios por módulo (decisões e vetores) e um modo livre em que o estudante cria o próprio desafio.
2. Destacar no fluxograma a linha em execução, ligando o desenho ao trace.
3. Acessibilidade AA e pacote SCORM.
4. Atualização em tempo real do painel por conexão contínua (SSE), no lugar da consulta a cada 5 segundos.

## Licença

O conteúdo dos desafios é distribuído sob CC BY-NC-SA 4.0. A licença do código será definida antes da publicação do repositório.
