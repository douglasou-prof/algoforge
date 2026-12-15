# AlgoForge

Fábrica de lógica e depuração: um objeto virtual de aprendizagem para o 1º ano dos cursos técnicos integrados em Informática. O estudante prevê o resultado de um algoritmo, executa o programa e acompanha, passo a passo, o valor de cada variável.

**Site publicado:** https://algoforge-six.vercel.app

**Repositório:** https://github.com/douglasou-prof/algoforge (privado)

## Estado do projeto

O parecer e a especificação estão concluídos. O MVP está em construção:

| Fase | Entrega | Situação |
|---|---|---|
| F0 | Parecer, objetivos de aprendizagem e especificação técnica | concluída |
| F1 | Interpretador de pseudocódigo com trace | concluída |
| F2 | Interface do desafio com tabela de predição e passo a passo | protótipo funcional |
| F3 | Modo caça aos bugs | protótipo funcional com 4 defeitos |
| F4 | Persistência local, ficha do estudante e painel do professor | protótipo funcional (modo local, por fichas JSON) |
| F5 | Acessibilidade, SCORM e publicação | publicação concluída; acessibilidade e SCORM pendentes |

## Como rodar

```bash
cd apps/web
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # 62 testes
pnpm build
```

O interpretador também roda pela linha de comando:

```bash
pnpm run:alg examples/soma.alg n=5
```

## O que já funciona

- Interpretador em TypeScript para um subconjunto de pseudocódigo em português, com tipos, condicionais, laços `enquanto` e `para`, vetores e operadores lógicos.
- Trace determinístico com linha, coluna, variáveis tipadas, condições avaliadas, saída e erros classificados.
- Desafio "Soma de 1 a N" com três casos, incluindo um caso-limite, previsão antes da execução e dicas progressivas.
- Reprodução do trace com controle de velocidade, atalhos de teclado e destaque da linha executada.
- Modo caça aos bugs com quatro defeitos clássicos (acumulador não inicializado, condição invertida, índice fora do vetor e laço sem incremento): execução do programa quebrado, marcação da linha, escolha da causa e correção validada por casos de teste.
- Laboratório livre com editor, entradas nomeadas e mensagens de erro na linha exata.
- Progresso salvo no próprio navegador: rascunho e dicas do desafio, diagnósticos e correções do caça aos bugs, execuções do laboratório, com restauração ao recarregar e sincronização entre abas.
- Tela "Meu progresso" com barra de atividades, identificação por apelido e código de turma, exportação da ficha em JSON e limpeza em duas etapas.
- Painel do professor sem servidor: importação de várias fichas JSON, fichas de demonstração, filtro por turma, indicadores da turma, taxa de resolução por bug, tabela de estudantes e exportação em CSV.

![Desafio com as previsões conferidas](capturas/desafio-conferido.png)

![Diagnóstico correto no modo caça aos bugs](capturas/bugs-diagnostico.png)

![Tela Meu progresso com a ficha do estudante](capturas/progresso-painel.png)

![Painel do professor com as fichas importadas](capturas/professor-importado.png)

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
  src/content/       desafios embutidos
  tests/             testes unitários, traces dourados e interface
capturas/            capturas de tela do protótipo
parecer-algoforge.md
especificacao-mvp-algoforge.md
schema-desafio.json
```

## Limites da versão atual

O progresso e as fichas ficam no armazenamento local do navegador. O painel do professor funciona por importação manual dos arquivos JSON: não há login, banco de dados nem sincronização automática entre dispositivos. A ficha não coleta nome completo, e-mail nem identificador de dispositivo.

## Próximos passos

1. API e banco para turmas com código e PIN, substituindo a troca manual de fichas e permitindo o painel em tempo real.
2. Editor com destaque de sintaxe e montagem por blocos.
3. Mais desafios de predição e de bugs, com a meta de 20 traces dourados.
4. Acessibilidade AA e pacote SCORM.

## Licença

O conteúdo dos desafios é distribuído sob CC BY-NC-SA 4.0. A licença do código será definida antes da publicação do repositório.
