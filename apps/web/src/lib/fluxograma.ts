/**
 * Fluxograma dos blocos do montador.
 * Função pura (sem React): calcula caixas, molduras de laço e decisão, e setas.
 * Cada laço e cada decisão viram uma moldura (como nos diagramas UML): o corpo fica dentro,
 * a decisão tem duas partes lado a lado, e não há linhas cruzando por cima dos nós.
 */
import type { Bloco } from "./blocos";

export type Ponto = { x: number; y: number };

export interface NoFluxo {
  id: string;
  forma: "terminal" | "acao";
  x: number;
  y: number;
  w: number;
  h: number;
  texto: string;
}

export interface ParteMoldura {
  x: number;
  y: number;
  w: number;
  h: number;
  rotulo?: string;
}

export interface Moldura {
  id: string;
  tipo: "se" | "laco";
  x: number;
  y: number;
  w: number;
  h: number;
  rotulo: string;
  partes: ParteMoldura[];
}

export interface SetaFluxo {
  pontos: Ponto[];
  rotulo?: string;
}

export interface Fluxograma {
  nos: NoFluxo[];
  molduras: Moldura[];
  setas: SetaFluxo[];
  largura: number;
  altura: number;
}

export const MEDIDAS = {
  acaoL: 200,
  acaoA: 40,
  aba: 26,
  recuo: 22,
  vao: 34,
  separacao: 26,
  margem: 24,
  terminalL: 130,
  terminalA: 34,
};

interface Caixa {
  w: number;
  h: number;
}

function textoDo(bloco: Bloco): string {
  switch (bloco.tipo) {
    case "ler":
      return `leia ${bloco.nome}`;
    case "escrever":
      return `escreva "${bloco.texto}"`;
    case "atribuir":
      return `${bloco.nome} <- ${bloco.expr}`;
    case "se":
      return `se ${bloco.expr}`;
    case "enquanto":
      return `enquanto ${bloco.expr}`;
    case "para":
      return `para ${bloco.nome} de 1 ate ${bloco.expr}`;
  }
}

function alturaLista(blocos: Bloco[]): number {
  let total = 0;
  blocos.forEach((bloco, posicao) => {
    total += caixaDe(bloco).h;
    if (posicao < blocos.length - 1) total += MEDIDAS.vao;
  });
  return total;
}

function caixaDe(bloco: Bloco): Caixa {
  const acao: Caixa = { w: MEDIDAS.acaoL, h: MEDIDAS.acaoA };
  if (bloco.tipo === "se") {
    const entao = caixaLista(bloco.filhos);
    const senao = caixaLista(bloco.senao);
    const w = MEDIDAS.recuo * 2 + entao.w + MEDIDAS.separacao + senao.w;
    const h = MEDIDAS.aba + MEDIDAS.recuo + Math.max(entao.h, senao.h) + MEDIDAS.recuo;
    return { w: Math.max(w, MEDIDAS.acaoL + MEDIDAS.recuo * 2), h };
  }
  if (bloco.tipo === "enquanto" || bloco.tipo === "para") {
    const corpo = caixaLista(bloco.filhos);
    return { w: MEDIDAS.recuo * 2 + Math.max(corpo.w, MEDIDAS.acaoL), h: MEDIDAS.aba + MEDIDAS.recuo + corpo.h + MEDIDAS.recuo };
  }
  return acao;
}

function caixaLista(blocos: Bloco[]): Caixa {
  if (blocos.length === 0) return { w: MEDIDAS.acaoL, h: 0 };
  const w = Math.max(...blocos.map((bloco) => caixaDe(bloco).w));
  return { w, h: alturaLista(blocos) };
}

class Desenho {
  nos: NoFluxo[] = [];
  molduras: Moldura[] = [];
  setas: SetaFluxo[] = [];
  maiorY = 0;
  maiorX = 0;

  registrar(x: number, y: number) {
    this.maiorX = Math.max(this.maiorX, x);
    this.maiorY = Math.max(this.maiorY, y);
  }
}

/** Desenha uma lista de blocos com o topo em `y`, à esquerda em `x`, ligando `entradas` ao primeiro. */
function lista(d: Desenho, blocos: Bloco[], x: number, y: number, entradas: Ponto[]): { y: number; saidas: Ponto[] } {
  let topo = y;
  let saidas: Ponto[] = entradas;
  for (const bloco of blocos) {
    const resultado = blocoDesenho(d, bloco, x, topo, saidas);
    saidas = resultado.saidas;
    topo = resultado.y;
  }
  return { y: topo, saidas: blocos.length ? saidas : [] };
}

function blocoDesenho(d: Desenho, bloco: Bloco, x: number, y: number, entradas: Ponto[]): { y: number; saidas: Ponto[] } {
  const caixa = caixaDe(bloco);
  const cx = x + caixa.w / 2;
  ligar(d, entradas, { x: cx, y });

  if (bloco.tipo === "se") {
    const entao = caixaLista(bloco.filhos);
    const senao = caixaLista(bloco.senao);
    const yParte = y + MEDIDAS.aba + MEDIDAS.recuo;
    const altura = Math.max(entao.h, senao.h);
    const disponivel = caixa.w - MEDIDAS.recuo * 2 - MEDIDAS.separacao;
    const total = entao.w + senao.w;
    const wEntao = Math.max(60, Math.round((disponivel * entao.w) / total));
    const wSenao = disponivel - wEntao;
    const p1: ParteMoldura = { x: x + MEDIDAS.recuo, y: yParte, w: wEntao, h: altura, rotulo: "verdadeiro" };
    const p2: ParteMoldura = { x: p1.x + wEntao + MEDIDAS.separacao, y: yParte, w: wSenao, h: altura, rotulo: "falso" };
    d.molduras.push({ id: `m-${bloco.id}`, tipo: "se", x, y, w: caixa.w, h: caixa.h, rotulo: textoDo(bloco), partes: [p1, p2] });

    lista(d, bloco.filhos, p1.x, p1.y, [{ x: p1.x + p1.w / 2, y: p1.y - MEDIDAS.recuo / 2 }]);
    lista(d, bloco.senao, p2.x, p2.y, [{ x: p2.x + p2.w / 2, y: p2.y - MEDIDAS.recuo / 2 }]);
    const fundo = y + caixa.h;
    d.registrar(x + caixa.w, fundo);
    return { y: fundo + MEDIDAS.vao, saidas: [p1, p2].map((parte) => ({ x: parte.x + parte.w / 2, y: fundo })) };
  }

  if (bloco.tipo === "enquanto" || bloco.tipo === "para") {
    const corpo = caixaLista(bloco.filhos);
    const corpoX = x + MEDIDAS.recuo;
    const corpoY = y + MEDIDAS.aba + MEDIDAS.recuo;
    d.molduras.push({
      id: `m-${bloco.id}`,
      tipo: "laco",
      x,
      y,
      w: caixa.w,
      h: caixa.h,
      rotulo: textoDo(bloco),
      partes: [{ x: corpoX, y: corpoY, w: corpo.w, h: corpo.h }],
    });
    const r = lista(d, bloco.filhos, corpoX, corpoY, [{ x: corpoX + corpo.w / 2, y: y + MEDIDAS.aba }]);
    const fundo = y + caixa.h;
    d.registrar(x + caixa.w, fundo);
    // Retorno do corpo para o topo da moldura.
    if (bloco.filhos.length > 0) {
      d.setas.push({
        pontos: [
          { x: corpoX + corpo.w / 2, y: r.y },
          { x: x + caixa.w - 6, y: r.y },
          { x: x + caixa.w - 6, y: y + MEDIDAS.aba + 6 },
        ],
        rotulo: "repete",
      });
    }
    const saida: Ponto[] = [{ x: x + caixa.w / 2, y: fundo }];
    d.setas.push({ pontos: [{ x: x + caixa.w / 2, y: y + caixa.h - 16 }, { x: x + caixa.w / 2, y: fundo }], rotulo: "falso" });
    return { y: fundo + MEDIDAS.vao, saidas: saida };
  }

  d.nos.push({ id: bloco.id, forma: "acao", x, y, w: MEDIDAS.acaoL, h: MEDIDAS.acaoA, texto: textoDo(bloco) });
  d.registrar(x + MEDIDAS.acaoL, y + MEDIDAS.acaoA);
  return { y: y + MEDIDAS.acaoA + MEDIDAS.vao, saidas: [{ x: x + MEDIDAS.acaoL / 2, y: y + MEDIDAS.acaoA }] };
}

/** Liga as saídas (0, 1 ou várias) ao ponto de entrada do próximo bloco. */
function ligar(d: Desenho, saidas: Ponto[], alvo: Ponto): void {
  if (saidas.length === 0) return;
  if (saidas.length === 1) {
    const saida = saidas[0] as Ponto;
    if (Math.abs(saida.x - alvo.x) < 0.5) d.setas.push({ pontos: [saida, alvo] });
    else {
      const meio = (saida.y + alvo.y) / 2;
      d.setas.push({ pontos: [saida, { x: saida.x, y: meio }, { x: alvo.x, y: meio }, alvo] });
    }
    return;
  }
  // Várias saídas: barra de junção horizontal e uma seta só até o alvo.
  const xs = saidas.map((saida) => saida.x);
  const esquerda = Math.min(...xs);
  const direita = Math.max(...xs);
  const centro = (esquerda + direita) / 2;
  const meio = ((saidas[0] as Ponto).y + alvo.y) / 2;
  for (const saida of saidas) d.setas.push({ pontos: [saida, { x: saida.x, y: meio }] });
  d.setas.push({ pontos: [{ x: esquerda, y: meio }, { x: direita, y: meio }] });
  d.setas.push({ pontos: [{ x: centro, y: meio }, alvo] });
}

export function fluxograma(blocos: Bloco[], larguraMinima = 520): Fluxograma {
  const d = new Desenho();
  const m = MEDIDAS.margem;
  const cx = m + MEDIDAS.acaoL / 2;
  const inicioY = m + 10;
  d.nos.push({ id: "inicio", forma: "terminal", x: cx - MEDIDAS.terminalL / 2, y: inicioY, w: MEDIDAS.terminalL, h: MEDIDAS.terminalA, texto: "Início" });
  const r = lista(d, blocos, m, inicioY + MEDIDAS.terminalA + MEDIDAS.vao, [{ x: cx, y: inicioY + MEDIDAS.terminalA }]);
  const fimY = r.y;
  ligar(d, r.saidas, { x: cx, y: fimY });
  d.nos.push({ id: "fim", forma: "terminal", x: cx - MEDIDAS.terminalL / 2, y: fimY, w: MEDIDAS.terminalL, h: MEDIDAS.terminalA, texto: "Fim" });
  d.registrar(cx + MEDIDAS.terminalL / 2, fimY + MEDIDAS.terminalA);
  return { nos: d.nos, molduras: d.molduras, setas: d.setas, largura: Math.max(larguraMinima, d.maiorX + m), altura: d.maiorY + m };
}
