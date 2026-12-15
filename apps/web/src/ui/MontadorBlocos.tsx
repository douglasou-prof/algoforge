import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import {
  adicionar,
  adicionarDentro,
  criarVariavel,
  editar,
  gerarCodigo,
  mover,
  moverPasso,
  remover,
  ROTULOS,
  TEM_FILHOS,
  variaveisSugeridas,
  type Bloco,
  type TipoBloco,
  type TipoVariavel,
  type Variavel,
} from "../lib/blocos";
import { destacar } from "../lib/highlight";
import { TrechosDestacados } from "./EditorCodigo";
import { FluxogramaBlocos } from "./Fluxograma";

const CHAVE = "algoforge:blocos:v1";
const TIPOS: TipoBloco[] = ["ler", "escrever", "atribuir", "se", "enquanto", "para"];
const TIPOS_VARIAVEL: TipoVariavel[] = ["inteiro", "real", "texto", "logico"];

interface Estado {
  arvore: Bloco[];
  variaveis: Variavel[];
}

function estadoInicial(): Estado {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const dados = JSON.parse(bruto) as Partial<Estado>;
      if (Array.isArray(dados.arvore) && Array.isArray(dados.variaveis)) {
        return { arvore: dados.arvore, variaveis: dados.variaveis };
      }
    }
  } catch {
    // Guardado estragado: começa vazio.
  }
  return { arvore: [], variaveis: [criarVariavel("n", "inteiro")] };
}

function resumo(bloco: Bloco): string {
  switch (bloco.tipo) {
    case "ler":
      return ` ${bloco.nome}`;
    case "escrever":
      return ` "${bloco.texto}"`;
    case "atribuir":
      return ` ${bloco.nome} <- ${bloco.expr}`;
    case "se":
      return ` ${bloco.expr}`;
    case "enquanto":
      return ` ${bloco.expr}`;
    case "para":
      return ` ${bloco.nome} de 1 ate ${bloco.expr}`;
  }
}

interface Contexto {
  arvore: Bloco[];
  aoMudar: (arvore: Bloco[]) => void;
  numeros: Map<string, number>;
  arrastando: { id: string; soltar: (alvoId: string | null) => void } | null;
  definirArrastando: (valor: { id: string; soltar: (alvoId: string | null) => void } | null) => void;
  focar: (id: string) => void;
  /** O bloco que está sendo arrastado; guardado em ref para o soltar funcionar antes de renderizar. */
  refArrastando: MutableRefObject<{ id: string; soltar: (alvoId: string | null) => void } | null>;
}

function AdicionarTipo({ rotulo, aoEscolher }: { rotulo: string; aoEscolher: (tipo: TipoBloco) => void }) {
  return (
    <span className="montador__adicionar">
      <select
        aria-label={rotulo}
        defaultValue=""
        onChange={(evento) => {
          if (!evento.target.value) return;
          aoEscolher(evento.target.value as TipoBloco);
          evento.target.value = "";
        }}
      >
        <option value="">+ bloco</option>
        {TIPOS.map((tipo) => (
          <option key={tipo} value={tipo}>
            {ROTULOS[tipo]}
          </option>
        ))}
      </select>
    </span>
  );
}

function CartaoBloco({ bloco, ctx }: { bloco: Bloco; ctx: Contexto }) {
  const { arvore, aoMudar, numeros, arrastando, definirArrastando, focar, refArrastando } = ctx;
  const numero = numeros.get(bloco.id) ?? 0;
  const nome = `Bloco ${numero}: ${ROTULOS[bloco.tipo]}`;

  function campo(valor: string, aoEditar: (texto: string) => void, rotulo: string, largura = 10) {
    return (
      <input
        className="montador__campo"
        style={{ width: `${largura}ch` }}
        aria-label={`${nome}, ${rotulo}`}
        value={valor}
        onChange={(evento) => aoEditar(evento.target.value)}
        onClick={(evento) => evento.stopPropagation()}
      />
    );
  }

  const campos = (
    <span className="montador__campos">
      {bloco.tipo === "ler" ? <>{campo(bloco.nome, (v) => aoMudar(editar(arvore, bloco.id, { nome: v })), "variável")}</> : null}
      {bloco.tipo === "escrever" ? <>{campo(bloco.texto, (v) => aoMudar(editar(arvore, bloco.id, { texto: v })), "mensagem", 14)}</> : null}
      {bloco.tipo === "atribuir" ? (
        <>
          {campo(bloco.nome, (v) => aoMudar(editar(arvore, bloco.id, { nome: v })), "variável")} <span aria-hidden="true">&larr;</span>{" "}
          {campo(bloco.expr, (v) => aoMudar(editar(arvore, bloco.id, { expr: v })), "expressão", 12)}
        </>
      ) : null}
      {bloco.tipo === "se" || bloco.tipo === "enquanto" ? (
        <>{campo(bloco.expr, (v) => aoMudar(editar(arvore, bloco.id, { expr: v })), "condição", 14)}</>
      ) : null}
      {bloco.tipo === "para" ? (
        <>
          {campo(bloco.nome, (v) => aoMudar(editar(arvore, bloco.id, { nome: v })), "contador")} de 1 ate{" "}
          {campo(bloco.expr, (v) => aoMudar(editar(arvore, bloco.id, { expr: v })), "limite", 8)}
        </>
      ) : null}
    </span>
  );

  const listaAninhada = (itens: Bloco[], rotuloLista: string, rotuloAdicionar: string, campoDestino: "filhos" | "senao") => (
    <div className="montador__corpo" role="group" aria-label={rotuloLista}>
      <span className="montador__rotulo-lista">{rotuloLista}</span>
      <ListaBlocos itens={itens} ctx={ctx} />
      <AdicionarTipo
        rotulo={rotuloAdicionar}
        aoEscolher={(tipo) => {
          const { arvore: nova, id } = adicionarDentro(arvore, bloco.id, tipo, campoDestino);
          aoMudar(nova);
          if (id) focar(id);
        }}
      />
    </div>
  );

  return (
    <li
      className={`montador__bloco montador__bloco--${bloco.tipo}${arrastando?.id === bloco.id ? " montador__bloco--arrastando" : ""}`}
      draggable
      onDragStart={(evento) => {
        evento.dataTransfer.effectAllowed = "move";
        const arraste = { id: bloco.id, soltar: (alvoId: string | null) => aoMudar(mover(arvore, bloco.id, alvoId)) };
        refArrastando.current = arraste;
        definirArrastando(arraste);
      }}
      onDragEnd={() => {
        refArrastando.current = null;
        definirArrastando(null);
      }}
      onDragOver={(evento) => {
        if (refArrastando.current) evento.preventDefault();
      }}
      onDrop={(evento) => {
        evento.preventDefault();
        evento.stopPropagation();
        refArrastando.current?.soltar(bloco.id);
        refArrastando.current = null;
        definirArrastando(null);
      }}
      data-bloco={bloco.id}
    >
      <div className="montador__linha">
        <span className="montador__nome">{ROTULOS[bloco.tipo]}</span>
        {campos}
        <span className="montador__acoes">
          <button
            type="button"
            className="montador__botao"
            aria-label={`Mover ${nome} para cima`}
            title="Mover para cima"
            onClick={() => aoMudar(moverPasso(arvore, bloco.id, -1))}
          >
            ↑
          </button>
          <button
            type="button"
            className="montador__botao"
            aria-label={`Mover ${nome} para baixo`}
            title="Mover para baixo"
            onClick={() => aoMudar(moverPasso(arvore, bloco.id, 1))}
          >
            ↓
          </button>
          <button
            type="button"
            className="montador__botao montador__botao--remover"
            aria-label={`Remover ${nome}`}
            title="Remover"
            onClick={() => aoMudar(remover(arvore, bloco.id))}
          >
            ✕
          </button>
        </span>
      </div>
      {bloco.tipo === "se" ? (
        <>
          {listaAninhada(bloco.filhos, `Então do bloco ${numero}`, `Adicionar bloco no então do bloco ${numero}`, "filhos")}
          {listaAninhada(bloco.senao, `Senão do bloco ${numero}`, `Adicionar bloco no senão do bloco ${numero}`, "senao")}
        </>
      ) : TEM_FILHOS[bloco.tipo] ? (
        listaAninhada(bloco.filhos, `Dentro do bloco ${numero}`, `Adicionar bloco dentro do bloco ${numero}`, "filhos")
      ) : null}
    </li>
  );
}

function ListaBlocos({ itens, ctx }: { itens: Bloco[]; ctx: Contexto }) {
  const { arvore, aoMudar, numeros, definirArrastando, arrastando, focar, refArrastando } = ctx;
  return (
    <ol
      className={`montador__lista${itens.length === 0 ? " montador__lista--vazia" : ""}`}
      onDragOver={(evento) => {
        if (refArrastando.current) evento.preventDefault();
      }}
      onDrop={(evento) => {
        evento.preventDefault();
        refArrastando.current?.soltar(null);
        refArrastando.current = null;
        definirArrastando(null);
      }}
    >
      {itens.map((bloco) => (
        <CartaoBloco key={bloco.id} bloco={bloco} ctx={ctx} />
      ))}
    </ol>
  );
}

interface MontadorBlocosProps {
  /** Recebe o programa gerado quando o estudante clica em "Usar no editor". */
  onUsar: (codigo: string) => void;
}

export function MontadorBlocos({ onUsar }: MontadorBlocosProps) {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  const [arrastando, definirArrastando] = useState<Contexto["arrastando"]>(null);
  const refArrastando = useRef<Contexto["arrastando"]>(null);

  useEffect(() => {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  }, [estado]);

  const codigo = useMemo(() => gerarCodigo(estado.arvore, estado.variaveis), [estado]);
  const trechos = useMemo(() => destacar(codigo), [codigo]);

  // Numeração em ordem de leitura, usada nos nomes acessíveis dos botões.
  const numeros = useMemo(() => {
    const mapa = new Map<string, number>();
    let contador = 0;
    const percorrer = (blocos: Bloco[]) => {
      for (const bloco of blocos) {
        contador += 1;
        mapa.set(bloco.id, contador);
        percorrer(bloco.filhos);
        percorrer(bloco.senao);
      }
    };
    percorrer(estado.arvore);
    return mapa;
  }, [estado.arvore]);

  function mudarArvore(arvore: Bloco[]) {
    setEstado((atual) => ({ ...atual, arvore }));
  }

  const ctx: Contexto = {
    arvore: estado.arvore,
    aoMudar: mudarArvore,
    numeros,
    arrastando,
    definirArrastando,
    refArrastando,
    focar: (id) =>
      requestAnimationFrame(() => {
        const campo = document.querySelector<HTMLInputElement>(`[data-bloco="${id}"] > .montador__linha input`);
        campo?.focus();
        campo?.select();
      }),
  };

  return (
    <section className="montador" aria-label="Montador de blocos">
      <div className="montador__topo">
        <h3>Montador de blocos</h3>
        <p className="muted">
          Encaixe os blocos na ordem do programa. Use as setas ou arraste para mudar de lugar. No fim, leve o
          código para o editor.
        </p>
        <button type="button" className="montador__alternar" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          {aberto ? "Ocultar montador" : "Abrir montador"}
        </button>
      </div>

      {aberto ? (
        <>
          <div className="montador__adicionar-topo" role="group" aria-label="Adicionar bloco ao programa">
            {TIPOS.map((tipo) => (
              <button
                key={tipo}
                type="button"
                className="paleta__botao"
                aria-label={`Adicionar ${ROTULOS[tipo]}`}
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => mudarArvore(adicionar(estado.arvore, tipo).arvore)}
              >
                <span className="paleta__rotulo">{ROTULOS[tipo]}</span>
              </button>
            ))}
          </div>

          <div className="montador__variaveis" role="group" aria-label="Variáveis do programa">
            <span className="montador__nome">Variáveis</span>
            {estado.variaveis.map((variavel, posicao) => (
              <span className="montador__variavel" key={variavel.id}>
                <input
                  className="montador__campo"
                  style={{ width: "8ch" }}
                  aria-label={`Nome da variável ${posicao + 1}`}
                  value={variavel.nome}
                  onChange={(evento) =>
                    setEstado((atual) => ({
                      ...atual,
                      variaveis: atual.variaveis.map((item) => (item.id === variavel.id ? { ...item, nome: evento.target.value } : item)),
                    }))
                  }
                />
                <select
                  aria-label={`Tipo da variável ${variavel.nome || posicao + 1}`}
                  value={variavel.tipo}
                  onChange={(evento) =>
                    setEstado((atual) => ({
                      ...atual,
                      variaveis: atual.variaveis.map((item) =>
                        item.id === variavel.id ? { ...item, tipo: evento.target.value as TipoVariavel } : item,
                      ),
                    }))
                  }
                >
                  {TIPOS_VARIAVEL.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="montador__botao montador__botao--remover"
                  aria-label={`Remover variável ${variavel.nome || posicao + 1}`}
                  onClick={() =>
                    setEstado((atual) => ({ ...atual, variaveis: atual.variaveis.filter((item) => item.id !== variavel.id) }))
                  }
                >
                  ✕
                </button>
              </span>
            ))}
            <button
              type="button"
              className="montador__botao"
              aria-label="Adicionar variável"
              onClick={() => setEstado((atual) => ({ ...atual, variaveis: [...atual.variaveis, criarVariavel("x", "inteiro")] }))}
            >
              + variável
            </button>
            <button
              type="button"
              className="montador__botao"
              aria-label="Declarar variáveis usadas nos blocos"
              onClick={() => setEstado((atual) => ({ ...atual, variaveis: variaveisSugeridas(atual.arvore, atual.variaveis) }))}
            >
              Declarar usadas
            </button>
          </div>

          <ListaBlocos itens={estado.arvore} ctx={ctx} />

          <FluxogramaBlocos blocos={estado.arvore} />

          <div className="montador__codigo">
            <span className="montador__nome">Código gerado</span>
            <pre aria-label="Código gerado pelos blocos" className="montador__pre">
              <TrechosDestacados trechos={trechos} />
            </pre>
            <div className="montador__barra">
              <button type="button" className="btn btn--primary" onClick={() => onUsar(codigo)}>
                Usar no editor
              </button>
              <button
                type="button"
                className="montador__botao"
                onClick={() => setEstado({ arvore: [], variaveis: [criarVariavel("n", "inteiro")] })}
              >
                Começar do zero
              </button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
