import { useMemo } from "react";
import type { Bloco } from "../lib/blocos";
import { fluxograma, type NoFluxo, type Ponto, type SetaFluxo } from "../lib/fluxograma";

const COR = {
  terminal: "#156a44",
  acao: "#2456d6",
  moldura: "#b45309",
  laco: "#0f766e",
};

/** Linha ortogonal: trechos inclinados ganham um cotovelo. */
function ortogonal(pontos: Ponto[]): Ponto[] {
  const saida: Ponto[] = [];
  for (const ponto of pontos) {
    const anterior = saida[saida.length - 1];
    if (anterior && anterior.x !== ponto.x && anterior.y !== ponto.y) saida.push({ x: ponto.x, y: anterior.y });
    saida.push(ponto);
  }
  return saida;
}

function caminho(pontos: Ponto[]): string {
  return ortogonal(pontos)
    .map((ponto, posicao) => `${posicao === 0 ? "M" : "L"} ${ponto.x} ${ponto.y}`)
    .join(" ");
}

function encurtar(texto: string, limite = 25): string {
  return texto.length > limite ? `${texto.slice(0, limite - 1)}…` : texto;
}

function noTerminal(no: NoFluxo): string {
  const r = no.h / 2;
  return `M ${no.x + r} ${no.y} h ${no.w - 2 * r} a ${r} ${r} 0 0 1 0 ${no.h} h ${-(no.w - 2 * r)} a ${r} ${r} 0 0 1 0 ${-no.h} z`;
}

function retangulo(x: number, y: number, w: number, h: number, r: number): string {
  return `M ${x + r} ${y} h ${w - 2 * r} a ${r} ${r} 0 0 1 ${r} ${r} v ${h - 2 * r} a ${r} ${r} 0 0 1 ${-r} ${r} h ${-(w - 2 * r)} a ${r} ${r} 0 0 1 ${-r} ${-r} v ${-(h - 2 * r)} a ${r} ${r} 0 0 1 ${r} ${-r} z`;
}

function Seta({ seta }: { seta: SetaFluxo }) {
  const pontos = ortogonal(seta.pontos);
  const ultimo = pontos[pontos.length - 1];
  const penultimo = pontos[pontos.length - 2];
  if (!ultimo || !penultimo) return null;
  const vertical = Math.abs(penultimo.x - ultimo.x) < 0.5;
  const rotuloX = vertical ? ultimo.x + 6 : (ultimo.x + penultimo.x) / 2;
  const rotuloY = vertical ? (ultimo.y + penultimo.y) / 2 : ultimo.y - 5;
  return (
    <g>
      <path d={caminho(seta.pontos)} fill="none" stroke="#5b6b8c" strokeWidth={1.6} markerEnd="url(#fluxo-seta)" strokeLinejoin="round" />
      {seta.rotulo ? (
        <text className="fluxo__rotulo" x={rotuloX} y={rotuloY} textAnchor={vertical ? "start" : "middle"} dy="0.35em">
          {seta.rotulo}
        </text>
      ) : null}
    </g>
  );
}

export function FluxogramaBlocos({ blocos, largura = 520 }: { blocos: Bloco[]; largura?: number }) {
  const desenho = useMemo(() => fluxograma(blocos, largura), [blocos, largura]);
  const vazio = blocos.length === 0;

  return (
    <figure className="fluxo">
      <figcaption>Fluxograma</figcaption>
      <div className="fluxo__rolagem">
        <svg
          className="fluxo__svg"
          width={desenho.largura}
          height={desenho.altura}
          viewBox={`0 0 ${desenho.largura} ${desenho.altura}`}
          role="img"
          aria-label={
            vazio
              ? "Fluxograma sem blocos"
              : `Fluxograma com ${desenho.nos.length - 2} ${desenho.nos.length - 2 === 1 ? "bloco" : "blocos"}`
          }
        >
          <defs>
            <marker id="fluxo-seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#5b6b8c" />
            </marker>
          </defs>

          {desenho.molduras.map((moldura) => (
            <g key={moldura.id}>
              <path d={retangulo(moldura.x, moldura.y, moldura.w, moldura.h, 10)} fill="#fffbeb" stroke={COR.moldura} strokeWidth={1.6} strokeDasharray="6 4" />
              <path
                d={`M ${moldura.x + 12} ${moldura.y + 26} v -18 a 8 8 0 0 1 8 -8 h ${Math.min(moldura.w - 32, moldura.rotulo.length * 7.2 + 24)} a 8 8 0 0 1 8 8 v 18 z`}
                fill="#fff7e6"
                stroke={COR.moldura}
                strokeWidth={1.4}
              />
              <text x={moldura.x + 24} y={moldura.y + 14} dominantBaseline="middle" className="fluxo__aba">
                <title>{moldura.rotulo}</title>
                {encurtar(moldura.rotulo, 34)}
              </text>
              {moldura.partes.map((parte, posicao) => (
                <g key={posicao}>
                  <rect x={parte.x} y={parte.y} width={parte.w} height={Math.max(parte.h, 30)} rx={6} fill="#ffffff" stroke="#e6d5b8" strokeDasharray="3 3" />
                  {parte.rotulo ? (
                    <text x={parte.x + parte.w / 2} y={parte.y - 4} textAnchor="middle" className="fluxo__rotulo">
                      {parte.rotulo}
                    </text>
                  ) : null}
                </g>
              ))}
            </g>
          ))}

          {desenho.setas.map((seta, posicao) => (
            <Seta key={posicao} seta={seta} />
          ))}

          {desenho.nos.map((no) => (
            <g key={no.id} className={`fluxo__no fluxo__no--${no.forma}`}>
              <path d={no.forma === "terminal" ? noTerminal(no) : retangulo(no.x, no.y, no.w, no.h, 8)} fill="#ffffff" stroke={COR[no.forma]} strokeWidth={2} />
              <title>{no.texto}</title>
              <text x={no.x + no.w / 2} y={no.y + no.h / 2} textAnchor="middle" dominantBaseline="middle">
                {encurtar(no.texto)}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {vazio ? <p className="muted fluxo__vazio">Adicione blocos para ver o desenho do programa.</p> : null}
    </figure>
  );
}
