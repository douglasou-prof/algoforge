/**
 * Destaque de sintaxe do pseudocódigo do AlgoForge.
 * Segue as mesmas regras do tokenizador do interpretador, mas nunca lança erro:
 * um texto ou comentário sem fechar continua com a cor dele até o fim da linha.
 */

export type ClasseDestaque =
  | "palavra-chave"
  | "tipo"
  | "logico"
  | "numero"
  | "texto"
  | "comentario"
  | "operador"
  | "pontuacao"
  | "nome";

export interface Trecho {
  texto: string;
  classe: ClasseDestaque | null;
}

const PALAVRAS_CHAVE = new Set([
  "algoritmo",
  "var",
  "inicio",
  "fim",
  "se",
  "entao",
  "senao",
  "fimse",
  "enquanto",
  "faca",
  "fimenquanto",
  "para",
  "de",
  "ate",
  "passo",
  "fimpara",
  "escreva",
  "leia",
]);

const TIPOS = new Set(["inteiro", "real", "texto", "logico", "vetor"]);
const LOGICOS = new Set(["e", "ou", "nao", "verdadeiro", "falso", "div", "mod"]);
const OPERADORES = new Set(["<-", "<>", "<=", ">=", "+", "-", "*", "/", "=", "<", ">"]);
const PONTUACAO = new Set([":", ";", ",", ".", "(", ")", "[", "]"]);

const LETRA = /[A-Za-zÀ-ÖØ-öø-ÿ_]/;
const LETRA_OU_DIGITO = /[A-Za-zÀ-ÖØ-öø-ÿ0-9_]/;
const DIGITO = /[0-9]/;

function classeDePalavra(palavra: string): ClasseDestaque {
  const minuscula = palavra.toLowerCase();
  if (PALAVRAS_CHAVE.has(minuscula)) return "palavra-chave";
  if (TIPOS.has(minuscula)) return "tipo";
  if (LOGICOS.has(minuscula)) return "logico";
  return "nome";
}

/** Divide o código em trechos com classe, mantendo quebras de linha e espaços como estavam. */
export function destacar(codigo: string): Trecho[] {
  const trechos: Trecho[] = [];
  let texto = "";
  let indice = 0;

  const adicionar = (classe: ClasseDestaque | null): void => {
    if (!texto) return;
    const ultimo = trechos[trechos.length - 1];
    if (ultimo && ultimo.classe === classe) ultimo.texto += texto;
    else trechos.push({ texto, classe });
    texto = "";
  };

  while (indice < codigo.length) {
    const char = codigo[indice] as string;
    const proximo = codigo[indice + 1];

    // Comentário até o fim da linha.
    if (char === "/" && proximo === "/") {
      adicionar(null);
      let fim = indice;
      while (fim < codigo.length && codigo[fim] !== "\n") fim += 1;
      trechos.push({ texto: codigo.slice(indice, fim), classe: "comentario" });
      indice = fim;
      continue;
    }

    // Texto entre aspas, com escapes; sem fechar, vai até o fim da linha.
    if (char === '"') {
      adicionar(null);
      let fim = indice + 1;
      while (fim < codigo.length && codigo[fim] !== '"' && codigo[fim] !== "\n") {
        fim += codigo[fim] === "\\" && fim + 1 < codigo.length && codigo[fim + 1] !== "\n" ? 2 : 1;
      }
      if (fim < codigo.length && codigo[fim] === '"') fim += 1;
      trechos.push({ texto: codigo.slice(indice, fim), classe: "texto" });
      indice = fim;
      continue;
    }

    if (DIGITO.test(char)) {
      adicionar(null);
      let fim = indice;
      let viuPonto = false;
      while (fim < codigo.length) {
        const atual = codigo[fim] as string;
        if (DIGITO.test(atual)) {
          fim += 1;
        } else if (atual === "." && !viuPonto && DIGITO.test(codigo[fim + 1] ?? "")) {
          viuPonto = true;
          fim += 1;
        } else {
          break;
        }
      }
      trechos.push({ texto: codigo.slice(indice, fim), classe: "numero" });
      indice = fim;
      continue;
    }

    if (LETRA.test(char)) {
      adicionar(null);
      let fim = indice + 1;
      while (fim < codigo.length && LETRA_OU_DIGITO.test(codigo[fim] as string)) fim += 1;
      const palavra = codigo.slice(indice, fim);
      trechos.push({ texto: palavra, classe: classeDePalavra(palavra) });
      indice = fim;
      continue;
    }

    const dois = codigo.slice(indice, indice + 2);
    if (OPERADORES.has(dois)) {
      adicionar(null);
      trechos.push({ texto: dois, classe: "operador" });
      indice += 2;
      continue;
    }

    if (OPERADORES.has(char)) {
      adicionar(null);
      trechos.push({ texto: char, classe: "operador" });
      indice += 1;
      continue;
    }

    if (PONTUACAO.has(char)) {
      adicionar(null);
      trechos.push({ texto: char, classe: "pontuacao" });
      indice += 1;
      continue;
    }

    texto += char;
    indice += 1;
  }

  adicionar(null);
  return trechos;
}

/** Quebra os trechos por linha, sem as quebras de linha, para o editor mostrar uma linha por vez. */
export function destacarLinhas(codigo: string): Trecho[][] {
  const linhas: Trecho[][] = [[]];
  for (const trecho of destacar(codigo)) {
    const partes = trecho.texto.split("\n");
    partes.forEach((parte, posicao) => {
      if (posicao > 0) linhas.push([]);
      if (parte) linhas[linhas.length - 1]?.push({ texto: parte, classe: trecho.classe });
    });
  }
  return linhas;
}
