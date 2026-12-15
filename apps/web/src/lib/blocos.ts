/**
 * Montagem por blocos: uma árvore de blocos que gera pseudocódigo AlgoForge.
 * Funções puras, para o componente só cuidar da tela e os testes do resto.
 */

export type TipoBloco = "ler" | "escrever" | "atribuir" | "se" | "enquanto" | "para";
export type TipoVariavel = "inteiro" | "real" | "texto" | "logico";

export interface Bloco {
  id: string;
  tipo: TipoBloco;
  /** Nome da variável (ler, atribuir, para). */
  nome: string;
  /** Expressão ou condição (atribuir, se, enquanto, para: limite). */
  expr: string;
  /** Texto da mensagem (escrever). */
  texto: string;
  /** Corpo do bloco (se, enquanto, para). */
  filhos: Bloco[];
  /** Caminho do "senão" (só em "se"). */
  senao: Bloco[];
}

export interface Variavel {
  id: string;
  nome: string;
  tipo: TipoVariavel;
}

export const ROTULOS: Record<TipoBloco, string> = {
  ler: "Ler",
  escrever: "Escrever",
  atribuir: "Atribuir",
  se: "Se / senão",
  enquanto: "Enquanto",
  para: "Para",
};

export const TEM_FILHOS: Record<TipoBloco, boolean> = {
  ler: false,
  escrever: false,
  atribuir: false,
  se: true,
  enquanto: true,
  para: true,
};

let sequencia = 0;
function novoId(prefixo: string): string {
  sequencia += 1;
  return `${prefixo}-${Date.now().toString(36)}-${sequencia}`;
}

export function criarBloco(tipo: TipoBloco): Bloco {
  const base: Bloco = { id: novoId("b"), tipo, nome: "n", expr: "", texto: "mensagem", filhos: [], senao: [] };
  if (tipo === "se" || tipo === "enquanto") base.expr = tipo === "se" ? "n > 0" : "n > 0";
  if (tipo === "para") base.expr = "10";
  if (tipo === "atribuir") base.expr = "0";
  return base;
}

export function criarVariavel(nome = "n", tipo: TipoVariavel = "inteiro"): Variavel {
  return { id: novoId("v"), nome, tipo };
}

/** Percorre a árvore, na ordem em que o código sai. */
function* todos(blocos: Bloco[]): Generator<Bloco> {
  for (const bloco of blocos) {
    yield bloco;
    yield* todos(bloco.filhos);
    yield* todos(bloco.senao);
  }
}

function clonar(arvore: Bloco[]): Bloco[] {
  return arvore.map((bloco) => ({ ...bloco, filhos: clonar(bloco.filhos), senao: clonar(bloco.senao) }));
}

/** Listas de blocos da árvore: a raiz, os corpos e os "senão". */
function listas(arvore: Bloco[]): { dono: Bloco | null; campo: "raiz" | "filhos" | "senao"; itens: Bloco[] }[] {
  const resultado: { dono: Bloco | null; campo: "raiz" | "filhos" | "senao"; itens: Bloco[] }[] = [
    { dono: null, campo: "raiz", itens: arvore },
  ];
  for (const bloco of todos(arvore)) {
    if (bloco.filhos.length > 0) resultado.push({ dono: bloco, campo: "filhos", itens: bloco.filhos });
    if (bloco.senao.length > 0) resultado.push({ dono: bloco, campo: "senao", itens: bloco.senao });
  }
  return resultado;
}

export function adicionar(arvore: Bloco[], tipo: TipoBloco): { arvore: Bloco[]; id: string } {
  const bloco = criarBloco(tipo);
  return { arvore: [...arvore, bloco], id: bloco.id };
}

export function adicionarDentro(arvore: Bloco[], paiId: string, tipo: TipoBloco, campo: "filhos" | "senao" = "filhos"): { arvore: Bloco[]; id: string } {
  const nova = clonar(arvore);
  const pai = [...todos(nova)].find((bloco) => bloco.id === paiId);
  if (!pai) return { arvore, id: "" };
  const bloco = criarBloco(tipo);
  pai[campo].push(bloco);
  return { arvore: nova, id: bloco.id };
}

export function remover(arvore: Bloco[], id: string): Bloco[] {
  const nova = clonar(arvore);
  for (const lista of listas(nova)) {
    const posicao = lista.itens.findIndex((bloco) => bloco.id === id);
    if (posicao >= 0) {
      lista.itens.splice(posicao, 1);
      return nova;
    }
  }
  return arvore;
}

/**
 * Move um bloco para o lugar do alvo: sobre um bloco com corpo, ele entra como primeiro filho;
 * sobre um bloco simples, ele entra logo antes. Com alvo nulo, vai para o fim da raiz.
 */
export function mover(arvore: Bloco[], id: string, alvoId: string | null): Bloco[] {
  if (id === alvoId) return arvore;
  const nova = clonar(arvore);
  let origem: Bloco | undefined;
  let listaOrigem: { itens: Bloco[] } | undefined;
  for (const lista of listas(nova)) {
    const posicao = lista.itens.findIndex((bloco) => bloco.id === id);
    if (posicao >= 0) {
      origem = lista.itens[posicao];
      listaOrigem = lista;
      lista.itens.splice(posicao, 1);
      break;
    }
  }
  if (!origem || !listaOrigem) return arvore;
  // Não deixa um bloco ir para dentro de si mesmo.
  if ([...todos(origem.filhos), ...todos(origem.senao)].some((bloco) => bloco.id === alvoId)) return arvore;

  if (alvoId === null) {
    (listas(nova).find((lista) => lista.campo === "raiz") as { itens: Bloco[] }).itens.push(origem);
    return nova;
  }
  for (const lista of listas(nova)) {
    const posicao = lista.itens.findIndex((bloco) => bloco.id === alvoId);
    if (posicao >= 0) {
      const alvo = lista.itens[posicao] as Bloco;
      if (TEM_FILHOS[alvo.tipo]) alvo.filhos.unshift(origem);
      else lista.itens.splice(posicao, 0, origem);
      return nova;
    }
  }
  listaOrigem.itens.push(origem);
  return arvore;
}

/** Troca o bloco de posição com o vizinho dentro da própria lista. */
export function moverPasso(arvore: Bloco[], id: string, passo: -1 | 1): Bloco[] {
  const nova = clonar(arvore);
  for (const lista of listas(nova)) {
    const posicao = lista.itens.findIndex((bloco) => bloco.id === id);
    if (posicao < 0) continue;
    const destino = posicao + passo;
    if (destino < 0 || destino >= lista.itens.length) return arvore;
    const [item] = lista.itens.splice(posicao, 1);
    lista.itens.splice(destino, 0, item as Bloco);
    return nova;
  }
  return arvore;
}

export function editar(arvore: Bloco[], id: string, mudanca: Partial<Pick<Bloco, "nome" | "expr" | "texto">>): Bloco[] {
  return arvore.map((bloco) => {
    if (bloco.id === id) return { ...bloco, ...mudanca };
    return { ...bloco, filhos: editar(bloco.filhos, id, mudanca), senao: editar(bloco.senao, id, mudanca) };
  });
}

/** Nomes usados nos blocos, para sugerir declarações. */
export function nomesUsados(arvore: Bloco[]): string[] {
  const nomes = new Set<string>();
  for (const bloco of todos(arvore)) {
    if ((bloco.tipo === "ler" || bloco.tipo === "atribuir" || bloco.tipo === "para") && bloco.nome.trim()) {
      nomes.add(bloco.nome.trim());
    }
  }
  return [...nomes];
}

function escaparTexto(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function linhaDoBloco(bloco: Bloco): string {
  switch (bloco.tipo) {
    case "ler":
      return `leia(${bloco.nome.trim() || "n"})`;
    case "escrever":
      return `escreva("${escaparTexto(bloco.texto)}")`;
    case "atribuir":
      return `${bloco.nome.trim() || "n"} <- ${bloco.expr.trim() || "0"}`;
    case "se":
      return `se ${bloco.expr.trim() || "verdadeiro"} entao`;
    case "enquanto":
      return `enquanto ${bloco.expr.trim() || "verdadeiro"} faca`;
    case "para":
      return `para ${bloco.nome.trim() || "i"} de 1 ate ${bloco.expr.trim() || "10"} faca`;
  }
}

const FIM: Partial<Record<TipoBloco, string>> = {
  se: "fimse",
  enquanto: "fimenquanto",
  para: "fimpara",
};

function linhasDe(blocos: Bloco[], recuo: string, saida: string[]): void {
  for (const bloco of blocos) {
    saida.push(recuo + linhaDoBloco(bloco));
    if (bloco.tipo === "se") {
      linhasDe(bloco.filhos, recuo + "  ", saida);
      if (bloco.senao.length > 0) {
        saida.push(recuo + "  senao");
        linhasDe(bloco.senao, recuo + "  ", saida);
      }
      saida.push(recuo + "fimse");
    } else if (TEM_FILHOS[bloco.tipo]) {
      linhasDe(bloco.filhos, recuo + "  ", saida);
      saida.push(recuo + (FIM[bloco.tipo] as string));
    }
  }
}

export function gerarCodigo(arvore: Bloco[], variaveis: Variavel[], nomeAlgoritmo = "meu_programa"): string {
  const linhas: string[] = [`algoritmo ${nomeAlgoritmo}`, "var"];
  for (const variavel of variaveis) {
    if (variavel.nome.trim()) linhas.push(`  ${variavel.nome.trim()}: ${variavel.tipo}`);
  }
  linhas.push("inicio");
  linhasDe(arvore, "  ", linhas);
  linhas.push("fim");
  return linhas.join("\n");
}

/** Variáveis declaradas que os blocos usam ou criam: nome, tipo inteiro por padrão. */
export function variaveisSugeridas(arvore: Bloco[], atuais: Variavel[]): Variavel[] {
  const declaradas = new Set(atuais.map((variavel) => variavel.nome.trim()));
  const novas = nomesUsados(arvore)
    .filter((nome) => !declaradas.has(nome))
    .map((nome) => criarVariavel(nome, "inteiro"));
  return [...atuais, ...novas];
}
