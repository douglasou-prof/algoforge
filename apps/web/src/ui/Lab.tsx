import { useRef, useState } from "react";
import { programaSoma } from "../content/desafio01";
import { run } from "../lib/interpreter";
import type { InputValue, RunResult } from "../lib/interpreter/types";
import { passoEm } from "../lib/trace";
import { CodeView } from "./CodeView";
import { EditorCodigo, type EditorCodigoRef } from "./EditorCodigo";
import { PaletaBlocos } from "./PaletaBlocos";
import { MontadorBlocos } from "./MontadorBlocos";
import { Player } from "./Player";
import { useProgresso } from "./progresso-contexto";
import { usePlayer } from "./usePlayer";

function lerEntradas(texto: string): Record<string, InputValue> {
  const entradas: Record<string, InputValue> = {};
  for (const parte of texto.split(/[,;\n]+/)) {
    const [nome, valor] = parte.split("=").map((pedaco) => pedaco.trim());
    if (!nome || valor === undefined || valor === "") continue;
    if (valor === "verdadeiro" || valor === "falso") entradas[nome] = valor === "verdadeiro";
    else if (!Number.isNaN(Number(valor))) entradas[nome] = Number(valor);
    else entradas[nome] = valor;
  }
  return entradas;
}

export function Lab() {
  const { atualizar } = useProgresso();
  const [codigo, setCodigo] = useState(programaSoma);
  const editorRef = useRef<EditorCodigoRef>(null);
  const [entradas, setEntradas] = useState("n = 5");
  const [resultado, setResultado] = useState<RunResult | null>(null);
  const [verCodigo, setVerCodigo] = useState(false);

  const player = usePlayer(resultado?.events.length ?? 0, resultado);
  const passo = resultado ? passoEm(resultado.events, player.indice) : undefined;

  function executar() {
    setResultado(run(codigo, { inputs: lerEntradas(entradas) }));
    atualizar((atual) => ({
      ...atual,
      laboratorio: { execucoes: atual.laboratorio.execucoes + 1 },
    }));
  }

  return (
    <div className="tela-lab">
      <section className="card">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Laboratório livre</p>
            <h1>Escreva, execute e acompanhe</h1>
          </div>
          <span className="pill pill--suave">pseudocódigo em português</span>
        </div>
        <p>
          Edite o programa, informe as entradas e execute. Cada linha mostra o valor das variáveis
          naquele momento. Erros de sintaxe e de execução aparecem com a linha exata.
        </p>
        <div className="lab__editor">
          <EditorCodigo
            id="codigo"
            rotulo="Programa"
            valor={codigo}
            onChange={setCodigo}
            descricao="Tab indenta com dois espaços"
            ref={editorRef}
            apoio={
              <>
                <PaletaBlocos onInserir={(texto) => editorRef.current?.inserir(texto)} />
                <MontadorBlocos
                  onUsar={(novo) => {
                    setCodigo(novo);
                    setResultado(null);
                    editorRef.current?.focar();
                  }}
                />
              </>
            }
          />
        </div>
        <div className="lab__barra">
          <label htmlFor="entradas">Entradas (nome = valor, separadas por vírgula)</label>
          <input
            id="entradas"
            value={entradas}
            onChange={(evento) => setEntradas(evento.target.value)}
            placeholder="n = 5"
          />
          <button type="button" className="btn btn--primary" onClick={executar}>
            Executar
          </button>
        </div>
        {resultado && resultado.error && (
          <p className="alerta alerta--erro" role="alert">
            Erro de {resultado.error.classe} na linha {resultado.error.linha}: {resultado.error.mensagem}
          </p>
        )}
        {resultado && (
          <div className="lab__destaque">
            <button
              type="button"
              className="link"
              aria-expanded={verCodigo}
              onClick={() => setVerCodigo((atual) => !atual)}
            >
              {verCodigo ? "Ocultar código destacado" : "Ver código com a linha atual destacada"}
            </button>
            {verCodigo && (
              <CodeView codigo={codigo} linhaAtual={passo?.linha} titulo="Programa executado" />
            )}
          </div>
        )}
      </section>

      {resultado && <Player trace={resultado} player={player} />}
    </div>
  );
}
