# AlgoForge: parecer de adequação e objetivos de aprendizagem

A proposta tem um conceito sólido e é tecnicamente viável no navegador. No formato original, porém, ela é uma lista de três funcionalidades, não um Objeto Virtual de Aprendizagem. Faltava o que define um OVA: público, objetivos de aprendizagem, percurso, avaliação, acessibilidade, mediação do professor e metadados de reuso. Público e objetivos estão definidos nesta versão; os demais itens continuam em aberto. A recomendação é melhorar antes de construir, não descartar. As três mecânicas têm base em pesquisa, mas cada uma precisa de um ajuste específico para não repetir erros já conhecidos: visualização passiva não ensina, fluxograma não vira código sozinho e "achar a linha errada" clicando tende a virar tentativa e erro.

## As três mecânicas atacam problemas reais

O problema que a proposta ataca é real. Estudantes travam na sintaxe antes de consolidar o raciocínio algorítmico, e a passagem de blocos visuais para texto é onde muitos desistem. O teste de mesa é uma habilidade difícil, pouco praticada de forma sistemática e fácil de observar em uma interface digital, o que faz dela um bom alvo para um OVA.

O modo de depuração também conversa com o currículo. A BNCC de Computação pede que o aluno "analise programas para detectar e remover erros" já no 7º ano (EF07CO02) e trabalhe níveis de abstração no Ensino Médio (EM13CO02) [5]. A Política Nacional de Educação Digital define o pensamento computacional como a capacidade de "compreender, analisar, definir, modelar, resolver, comparar e automatizar problemas e suas soluções", com criação e adaptação de algoritmos [6]. Isso sustenta a justificativa pedagógica e institucional do projeto.

O visualizador de ordenação é a parte mais fraca em termos de objetivo de aprendizagem. Comparar Bubble, Selection e Insertion ensina análise de algoritmos, não lógica de programação. As duas coisas são válidas, mas são habilidades diferentes e não deveriam dividir o mesmo objetivo de um módulo introdutório.

## Nota por critério

A avaliação abaixo considera o que a proposta original entregava, não o potencial do conceito.

| Critério | O que existia na proposta original | Nota (0–5) | Lacuna na versão original |
|---|---|---|---|
| Relevância curricular | Tema atual, alinhado à BNCC de Computação e à PNED | 4 | Explicitar habilidades e ano escolar |
| Público, objetivos e pré-requisitos | Nada definido | 1 | Quem é o aluno, o que ele saberá fazer no fim |
| Design de atividades | Três mecânicas descritas em uma linha cada | 2 | Agência do aluno, sequência, dificuldade progressiva |
| Avaliação da aprendizagem | Ausente | 1 | Pré-teste, feedback formativo, tarefa de transferência |
| Gamificação | Medalhas e placar | 2 | Métrica justa, critério de domínio, proteção contra ranking tóxico |
| Acessibilidade | Ausente | 1 | Teclado, leitor de tela, alternativa textual, contraste |
| Mediação do professor | Ausente | 1 | Guia, painel da turma, modo de aula, versão impressa |
| Metadados e interoperabilidade | Ausente | 1 | LOM/SCORM/xAPI, exportação para Moodle |
| Viabilidade técnica | Totalmente possível em web | 4 | Definir pilha, interpretador e limites de execução |
| Plano de validação | Ausente | 1 | Piloto, SUS, ganho pré/pós |

A média simples é 1,8 de 5. A nota alta em viabilidade técnica não compensa a ausência de projeto instrucional: um OVA tecnicamente impecável e pedagogicamente vago vira demonstração de software, não material de ensino. Com a definição de público e objetivos, que eleva esse critério de 1 para 4, a média sobe para 2,1.

## A proposta descreve funções, não um percurso de aprendizagem

Na prática, um OVA se define por um objetivo de aprendizagem, uma atividade que exige do aluno mais do que assistir, uma forma de avaliar o que ele aprendeu e um contexto de uso reutilizável por outro professor. A proposta original descrevia telas e mecânicas, mas não dizia o que o estudante deveria ser capaz de fazer ao final, em quanto tempo, com quais pré-requisitos e como isso seria verificado.

Também vale separar dois artefatos que a proposta mistura. A plataforma é o software: contas, turmas, trilhas, painel. O OVA é a unidade de ensino reutilizável: um desafio ou uma sequência curta com objetivo, atividade, avaliação e metadados próprios. Um professor de outra escola deve conseguir baixar o módulo "Laços com acumulador" e usar no Moodle dele. Se tudo ficar acoplado à plataforma, o material não é reutilizável e perde a característica que define o formato.

## Teste de mesa animado: o aluno precisa prever antes de ver

A meta-análise de Hundhausen, Douglas e Stasko reuniu mais de 20 experimentos controlados com visualização de algoritmos e chegou a uma conclusão desconfortável para quem projeta animações: estudantes que apenas assistiam às visualizações não tiveram ganho significativo sobre quem usou material convencional [1]. Os casos bem-sucedidos usavam a visualização como suporte para atividades ativas, como previsão do próximo passo, análise de "e se" e exercícios de programação.

Dois experimentos da mesma revisão apontam riscos diretos para o AlgoForge. No estudo de Price, depurar com uma visão animada não foi diferente de depurar sem ela [1]. No estudo de Mulholland, quem usou o rastreador gráfico resolveu menos problemas do que quem usou rastreadores textuais [1]. A previsão também não é garantia: no estudo de Jarc, o grupo que fazia previsões passou mais tempo usando a ferramenta, sem diferença no pós-teste [1]. A leitura correta é que a animação precisa alimentar uma decisão do aluno, não substituí-la.

O ajuste é transformar o painel lateral em um alvo de previsão. O aluno preenche a tabela de teste de mesa (valores das variáveis, resultado da condição) antes de avançar; o sistema executa um passo e compara com o que ele previu. Em um laço que soma de 1 a 5, por exemplo, ele digita os valores de `soma` e `i` antes de cada iteração, e o sistema destaca a primeira divergência. Quando o valor não confere, a explicação mostra onde o modelo mental dele falhou. A animação vira conferência, não aula. Sem isso, o painel corre o risco de ensinar o aluno a apertar "próximo".

## Do fluxograma ao texto, o salto precisa de andaimes

Montar fluxograma ajuda a organizar o pensamento, mas o modelo visual não se converte automaticamente em código textual. A própria lógica de "representação fiel" foi a hipótese que a meta-análise de Hundhausen derrubou: ver a estrutura certa não garante que o aluno consiga produzi-la em outra linguagem [1].

A solução é manter as duas representações sincronizadas e retirar o apoio aos poucos. O aluno vê o fluxo e o pseudocódigo lado a lado, com a linha destacada nos dois. Depois monta o pseudocódigo a partir de blocos; em seguida resolve um problema de Parsons, arrastando linhas embaralhadas para a ordem correta, com distratores; por fim escreve o código com o editor vazio.

Os problemas de Parsons têm evidência consistente para essa etapa intermediária. Comparados a escrever código do zero, eles reduzem carga cognitiva e tempo de resolução sem piorar o desempenho [2]. Em estudo com alunos de baixa autoeficácia, quem recebeu esse tipo de andaime teve desempenho prático significativamente melhor [3]. É a peça que falta entre blocos e texto, e é barata de construir: arrastar, ordenar e validar.

## Caça aos bugs: sem protocolo, vira tentativa e erro

Estudos de protocolo verbal mostram que novatos não rastreiam o programa de forma sistemática: eles constroem um modelo mental parcial e testam hipóteses sobre ele [4]. Se a interface pede apenas "clique na linha errada", o aluno pode acertar por eliminação, sem entender o defeito. Com tentativas ilimitadas, a taxa de acerto sobe e a aprendizagem não acompanha.

O desenho precisa exigir três coisas antes da correção: o valor esperado, o valor observado e uma hipótese sobre a causa. O feedback pode ser escalonado em três níveis (dica conceitual, dica estrutural, apontamento da linha), e a resolução só conta quando o aluno explica em uma frase por que o programa falhava.

O catálogo de bugs também precisa ser mais amplo do que os quatro exemplos citados. Os casos de loop infinito, condição invertida, acumulador não inicializado e índice fora do limite são bons pontos de partida, mas o currículo real inclui erro de um a mais (off-by-one), atribuição no lugar de comparação, precedência de operadores, `enquanto` no lugar de `faça-enquanto`, atualização do acumulador na posição errada, comparação de texto com número e problema de escopo.

A execução precisa ser determinística e limitada. O interpretador roda em Web Worker, com teto de passos, para que um loop infinito do aluno não trave a aba. Cada passo gera um evento (linha, variável, condição avaliada), que alimenta tanto o painel quanto o registro de aprendizagem.

## "Menor número de passos" premia o código errado

A medalha de "Código Limpo" por menor número de instruções tem um problema conceitual: código limpo é legível, nomeado e estruturado, não comprimido. Uma métrica de menor contagem recompensa soluções espertas, variáveis de uma letra e remoção de comentários, exatamente o oposto do que se quer ensinar. Ela também é fácil de burlar: o aluno pode submeter uma solução errada que falha rápido.

O critério de eficiência só faz sentido depois da correção. Uma escala possível: a solução passa nos testes; fica dentro de uma faixa de tolerância em relação à solução de referência; usa nomes legíveis e estrutura previsível; e o aluno demonstrou rastreamento sistemático (preencheu a tabela, formulou hipóteses, não pediu todas as dicas). A medalha deveria premiar o processo, não o atalho.

O placar da turma também merece cuidado. Ranking público desmotiva justamente quem mais precisa de apoio, e a posição depende de tempo de tela, não de compreensão. Como a turma é formada por menores de idade, qualquer ranking exige base legal, minimização de dados e consentimento no contexto escolar [7]. A alternativa é um placar opcional, com apelido, código de turma, reinício semanal e exibição de progresso pessoal em vez de posição. Ou nenhum placar no MVP.

## Sem avaliação, o placar mede cliques

A lacuna mais grave é o instrumento que prova que o OVA ensina. Sem um pré-teste de diagnóstico, um feedback formativo que diga o que está errado, uma tarefa de transferência (resolver um problema novo sem dica) e um pós-teste, a única coisa medida será a interação com a interface.

Os eventos de interação precisam ser registrados em formato padronizado, como xAPI, para que o mesmo registro funcione no Moodle e em outras plataformas [8]. Cada tentativa, dica usada, tipo de erro e tempo por etapa vira um statement. Com esses dados, o professor vê quem travou em qual conceito e o projeto consegue medir ganho de aprendizagem no piloto, não só engajamento.

O plano mínimo de validação cabe em uma turma: teste de usabilidade com cinco a oito estudantes, avaliação heurística com dois professores, piloto de quatro semanas com pré e pós-teste, e SUS para medir usabilidade percebida. Sem isso, não há como distinguir um produto que funciona de um que apenas diverte.

## Acessibilidade e LGPD entram no projeto

A mecânica é visual e baseada em arrastar, o que cria barreiras para estudantes com deficiência visual, motora ou cognitiva. Um OVA para escola pública precisa funcionar com teclado, leitor de tela, zoom de 200%, contraste alto e nenhuma informação transmitida só por cor. A alternativa textual (tabela de rastreamento e editor de código) não é um extra: é o que permite usar o material com quem não consegue operar blocos.

A Lei Geral de Proteção de Dados se aplica diretamente porque os titulares são crianças e adolescentes [7]. O desenho deve coletar o mínimo: apelido em vez de nome completo, código de turma em vez de e-mail, retenção curta e exclusão a pedido. Se o piloto virar pesquisa publicável, o projeto precisa de aprovação em comitê de ética.

## O professor está ausente

Nenhuma linha da proposta trata de quem aplica o material. Sem um guia de uso, alinhamento explícito às habilidades da BNCC, plano de aula, versão impressa para quando não houver internet e um painel de turma, o OVA depende do professor que o criou. Um editor de desafios, mesmo simples, com esquema JSON validado, é o que permite ao professor adaptar o conteúdo ao próprio currículo e manter a plataforma viva depois da primeira turma.

O modo de aula também importa: entrar com código de sala, sem cadastro individual, resolve boa parte do atrito em laboratório escolar e reduz o volume de dados pessoais coletados.

## Três módulos é escopo demais para a primeira versão

O MVP deve entregar uma trilha curta, não uma plataforma completa. Uma sequência de oito desafios, três bugs com protocolo de depuração, o visualizador de ordenação em versão de predição (o aluno prevê a próxima troca antes de ver) e um modo de aula com código de sala já permite testar todas as hipóteses pedagógicas. A "corrida" entre algoritmos é divertida e serve como gancho motivacional, mas ensina pouco sobre lógica de programação e pode ficar para a segunda versão, como OVA separado.

O custo de produção está subestimado. Cada desafio exige enunciado, casos de teste, solução de referência, dicas escalonadas e variantes com bug. O trabalho de conteúdo costuma consumir mais tempo do que o de interface, e a proposta não prevê quem escreve nem como esse conteúdo é revisado.

## O que precisa ser definido antes de construir

| Definição | Por que trava a construção | Decisão ou sugestão |
|---|---|---|
| Público e nível | Muda linguagem, bugs e carga cognitiva | 1º ano do Ensino Médio Integrado em Informática |
| Objetivos de aprendizagem | Sem eles, não há avaliação | Treze objetivos, OA1 a OA13, com critérios de domínio |
| Dialeto do pseudocódigo | Define o interpretador e o editor | Palavras em português, tipagem simples, sem bibliotecas |
| Linguagem alvo | Define a saída para código | Python como padrão, com exportação de pseudocódigo |
| Duração e modalidade | Muda o tamanho dos desafios | Módulos de 15 a 20 minutos, usáveis em aula de 50 |
| Avaliação e dados | Define o modelo de eventos e o painel | xAPI, pré/pós, tarefa de transferência |
| Acessibilidade | Muda a arquitetura da interface | Meta WCAG 2.2 nível AA desde o primeiro protótipo |
| LMS e metadados | Define o empacotamento | LOM, exportação SCORM 2004 e integração LTI |
| Licença | Define o reuso por outras escolas | Creative Commons BY-NC-SA |
| Validação | Define o cronograma do piloto | Uma turma, quatro semanas, pré e pós-teste |

## Objetivos de aprendizagem para o 1º ano do técnico integrado

O público é o estudante do 1º ano do Ensino Médio Integrado em Informática, em cursos como Técnico em Informática ou Técnico em Desenvolvimento de Sistemas. Ele tem entre 14 e 16 anos, acabou de concluir o Ensino Fundamental e cursa a unidade de lógica e linguagem de programação. Em um PPC típico, como o do Técnico em Informática Integrado do IFPR, essa unidade tem 100 horas anuais e três aulas semanais, e cobre variáveis, operadores, estruturas de controle e vetores [9]. Não há pré-requisito de programação: parte da turma já mexeu com jogos ou robótica, parte nunca escreveu uma linha de código.

Duas decisões valem para todos os objetivos. O pseudocódigo usa palavras em português, e a linguagem textual de saída acompanha o PPC do curso (Python, C ou JavaScript); os objetivos foram escritos para funcionar nas três. O módulo de ordenação trabalha a comparação empírica do número de comparações e trocas, não complexidade assintótica, que fica para Estruturas de Dados no 2º ano.

### Objetivo geral

Ao final do OVA, o estudante será capaz de construir, rastrear e corrigir algoritmos com variáveis, seleção e repetição, explicando o estado da memória em cada passo. Também será capaz de comparar algoritmos de ordenação por consumo de comparações e trocas, justificando cada correção e cada escolha com evidência de teste, em pseudocódigo e na linguagem textual adotada pelo curso.

### Objetivos específicos

**Módulo 1 — Representar e prever**

- **OA1. Identificar** entradas, saídas e variáveis de um problema, atribuindo a cada uma o tipo adequado (inteiro, real, texto ou lógico), em pelo menos 4 de 5 problemas propostos.
- **OA2. Construir** algoritmos com sequência, seleção (se/senão, se/senão se) e repetição (enquanto, para) que resolvam o problema, passando em todos os casos visíveis e em pelo menos um caso-limite revelado só na correção.
- **OA3. Prever**, antes da execução, o valor de cada variável e o resultado de cada condição a cada passo, com pelo menos 80% de acerto em sequências de 10 passos.
- **OA4. Explicar** a diferença entre o estado previsto e o estado real, nomeando o conceito envolvido (inicialização, atualização, condição de parada ou escopo).

**Módulo 2 — Depurar**

- **OA5. Classificar** um erro de lógica em uma das categorias do curso (inicialização, atualização, condição de parada, comparação no lugar de atribuição, índice), justificando a escolha.
- **OA6. Localizar** a linha defeituosa por rastreamento sistemático, registrando hipótese e evidência antes de testar, sem recorrer a tentativa e erro.
- **OA7. Corrigir** o algoritmo com uma alteração pontual que elimine o defeito sem reescrevê-lo e validar a correção com casos de teste, incluindo os casos-limite de zero itens, um item e valores repetidos.
- **OA8. Explicar** o defeito em linguagem natural e propor um caso de teste que o teria revelado antes da correção.

**Módulo 3 — Comparar algoritmos**

- **OA9. Simular** passo a passo o comportamento de Bubble, Selection e Insertion Sort sobre um vetor de até 8 elementos, registrando o número de comparações e de trocas.
- **OA10. Comparar** os três algoritmos em entradas ordenadas, invertidas e aleatórias, relacionando as diferenças ao comportamento de cada um (número de trocas, número de passagens, custo quando o vetor já está ordenado).
- **OA11. Justificar** a escolha de um algoritmo para um cenário dado, usando os dados coletados (tamanho da entrada, ordem inicial e custo de troca) como argumento.

**Objetivos transversais**

- **OA12. Persistir** diante do erro, tratando a falha como informação: concluir pelo menos 2 de 3 desafios sem a dica de nível 3 e sem reiniciar a atividade.
- **OA13. Revisar** o algoritmo de um colega com base nos critérios do módulo (rastreamento correto, casos-limite testados, nomes legíveis), apontando um ponto forte e uma melhoria. Depende do modo colaborativo, previsto para a segunda versão.

### Critérios de domínio

| Conjunto | Critério | Como medir |
|---|---|---|
| OA1 e OA2 | Algoritmo correto em todos os casos visíveis e em pelo menos um caso-limite | Banco de testes automático |
| OA3 e OA4 | 80% de acerto na predição e explicação coerente da primeira divergência | Comparação passo a passo e rubrica |
| OA5 a OA8 | 2 de 3 bugs resolvidos sem a dica de nível 3, com teste proposto válido | Registro de eventos e rubrica |
| OA9 a OA11 | Tabela de rastreamento correta e justificativa sustentada por contagens | Comparação com trace de referência e rubrica |
| Transferência | Problema novo resolvido com no máximo uma dica | Tarefa final sem consulta |

### Alinhamento curricular

| Objetivos | BNCC Computação [5] | Componente típico do PPC | Evidência de aprendizagem |
|---|---|---|---|
| OA1 | EF06CO05, retomada de entradas, saídas e tipos | Variáveis e tipos de dados | Esquema de variáveis preenchido |
| OA2 | EM13CO02 | Estruturas de controle | Algoritmo aprovado no banco de testes |
| OA3 e OA4 | EM13CO02 | Estruturas de controle | Tabela de teste de mesa |
| OA5 a OA8 | EF07CO02, retomada, e competência específica 5 da área | Análise de programas | Registro de hipótese e correção validada |
| OA9 a OA11 | EM13CO03 | Vetores e ordenação | Trace e justificativa escrita |
| OA12 e OA13 | Competência específica 7 da área | Prática profissional | Registro de eventos e revisão entre pares |

### Sequência de desafios

| # | Desafio | Objetivos | Nível |
|---|---|---|---|
| 1 | Média de três notas: identificar entradas, saídas e tipos | OA1 | Entrada |
| 2 | Aprovação com se/senão se | OA1, OA2 | Básico |
| 3 | Contagem de 1 a N com enquanto | OA2, OA3 | Básico |
| 4 | Soma de 1 a N com acumulador | OA3, OA4 | Intermediário |
| 5 | Bug: acumulador não inicializado | OA5 a OA8 | Intermediário |
| 6 | Bug: condição de parada errada, loop infinito | OA5 a OA8 | Intermediário |
| 7 | Bug: índice fora do vetor | OA5 a OA8 | Avançado |
| 8 | Ordenação: prever a próxima troca e comparar os três algoritmos | OA9 a OA11 | Avançado |

Com oito desafios de 15 a 20 minutos, a trilha ocupa de três a quatro aulas de 50 minutos no total, o que cabe nas primeiras semanas do componente. Cada desafio precisa de enunciado, casos de teste, solução de referência, três níveis de dica e, nos desafios 5 a 7, uma variante com bug. Esse é o trabalho de conteúdo que a proposta original não dimensionava.

## Proposta revisada

> AlgoForge é um OVA modular para o 1º ano do Ensino Médio Integrado em Informática que desenvolve raciocínio algorítmico por meio de ciclos de predição e verificação sobre pseudocódigo em português. Cada módulo parte de um problema contextualizado, exige que o aluno represente a solução e preveja o estado das variáveis antes de executar, e retira o apoio aos poucos, de blocos a problemas de Parsons até a escrita livre. O modo de depuração exige hipótese e evidência, não apenas o clique na linha. O progresso é registrado em xAPI e o professor acompanha a turma por um painel, sem ranking público obrigatório.

O ciclo de aprendizagem fica assim:

![Ciclo de aprendizagem revisado do AlgoForge: desafio, representação, predição, execução, depuração com protocolo e transferência para código](/home/ubuntu/algoforge/ciclo.png)

## Veredito

A proposta está adequada como conceito e como base técnica. Não está adequada como OVA no formato atual. Público e objetivos, que eram as lacunas mais graves, estão definidos acima. Restam quatro melhorias obrigatórias antes da construção: trocar a visualização passiva por predição e verificação; inserir Parsons e representação dupla entre blocos e texto; transformar a caça aos bugs em protocolo de depuração; e incluir avaliação, acessibilidade, mediação docente e metadados. Com esses ajustes, o MVP é construível como aplicação web com interpretador próprio, sem dependência de execução de código arbitrário.

## Referências

[1]: https://www.sciencedirect.com/science/article/pii/S1045926X02902375 "A Meta-Study of Algorithm Visualization Effectiveness"
[2]: https://dl.acm.org/doi/10.1145/3141880.3141895 "Solving Parsons Problems Versus Fixing and Writing Code"
[3]: https://arxiv.org/html/2311.18115v1 "Understanding the Effects of Using Parsons Problems to Scaffold Code Writing"
[4]: https://dl.acm.org/doi/10.1145/3589004 "A Think-Aloud Study of Novice Debugging"
[5]: https://www.gov.br/mec/pt-br/escolas-conectadas/arquivos/BNCCComputaoCompletodiagramado.pdf "BNCC Computacao Complemento"
[6]: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14533.htm "Lei 14.533 de 2023 Política Nacional de Educação Digital"
[7]: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm "Lei 13.709 de 2018 Lei Geral de Proteção de Dados"
[8]: https://adlnet.gov/projects/xapi/ "ADL Experience API"
[9]: https://ifpr.edu.br/quedas-do-iguacu/wp-content/uploads/sites/24/2017/08/PPC-Medio-Integrado-em-Tecnico-em-Informatica.pdf "PPC do Curso Técnico em Informática Integrado do IFPR"
