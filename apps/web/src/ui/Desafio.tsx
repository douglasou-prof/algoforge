import { useMemo, useState } from "react";
import { desafio01 } from "../content/desafio01";
import { run } from "../lib/interpreter";
import type { RunResult } from "../lib/interpreter/types";
import { passoEm, saidaCorresponde } from "../lib/trace";
import { CodeView } from "./CodeView";
import { Player } from "./Player";
import { usePlayer } from "./usePlayer";

export function Desafio() {
  const desafio = desafio01;
  const [previsoes, setPrevisoes] = useState<Record<string, string>>({});
  const [resultados, setResultados] = useState<Record<string, RunResult> | null>(null);
  const [casoAtivo, setCasoAtivo] = useState(desafio.casos[0]?.id ?? "");
  const [dicasVisiveis, setDicasVisiveis] = useState(0);

  const trace = resultados?.[casoAtivo];
  const player = usePlayer(trace?.events.length ?? 0, trace);
  const passo = trace ? passoEm(trace.events, player.indice) : undefined;

  const acertos = useMemo(() => {
    if (!resultados) return 0;
    return desafio.casos.filter((caso) =>
      saidaCorresponde(previsoes[caso.id] ?? "", resultados[caso.id]),
    ).length;
  }, [desafio.casos, previsoes, resultados]);

  function conferir() {
    const proximos: Record<string, RunResult> = {};
    for (const caso of desafio.casos) {
      proximos[caso.id] = run(desafio.programa, { inputs: caso.entrada });
    }
    setResultados(proximos);
  }

  function refazer() {
    setResultados(null);
    setPrevisoes({});
    setDicasVisiveis(0);
  }

  return (
    <div className="tela-desafio">
      <section className="card enunciado">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Desafio · módulo {desafio.modulo}</p>
            <h1>{desafio.titulo}</h1>
          </div>
          <span className="pill">{desafio.dificuldade}</span>
        </div>
        <p>{desafio.enunciado}</p>
        <p className="contexto">{desafio.contexto}</p>
        <ul className="chips" aria-label="Informações do desafio">
          <li>{desafio.tempoEstimadoMin} min</li>
          <li>objetivos {desafio.objetivos.join(", ")}</li>
          <li>3 casos de teste</li>
        </ul>
      </section>

      <div className="duas-colunas">
        <section className="card">
          <CodeView codigo={desafio.programa} linhaAtual={passo?.linha} titulo="Programa completo" />
          <p className="legenda">
            O programa lê N e soma os números de 1 até N. Durante o passo a passo, a linha que acabou
            de executar fica destacada.
          </p>
        </section>

        <section className="card previsao" aria-labelledby="titulo-previsao">
          <div className="card__top">
            <h2 id="titulo-previsao">1. Faça sua previsão</h2>
            <span className="pill pill--suave">
              {resultados ? "resultado da execução" : "sem executar"}
            </span>
          </div>
          <p>
            Antes de rodar, escreva o que o programa deve mostrar em cada caso. Prever o resultado força
            você a simular o laço mentalmente.
          </p>
          <table className="previsao__tabela">
            <thead>
              <tr>
                <th scope="col">Caso</th>
                <th scope="col">Previsão</th>
                <th scope="col">Saída real</th>
              </tr>
            </thead>
            <tbody>
              {desafio.casos.map((caso) => {
                const resultado = resultados?.[caso.id];
                const certo = resultado ? saidaCorresponde(previsoes[caso.id] ?? "", resultado) : false;
                return (
                  <tr key={caso.id}>
                    <th scope="row">
                      {caso.descricao}
                      {caso.casoLimite && <span className="tag">caso-limite</span>}
                      <span className="entrada">
                        {Object.entries(caso.entrada)
                          .map(([nome, valor]) => `${nome} = ${valor}`)
                          .join(", ")}
                      </span>
                    </th>
                    <td>
                      <label className="sr-only" htmlFor={`previsao-${caso.id}`}>
                        Previsão para {caso.descricao}
                      </label>
                      <input
                        id={`previsao-${caso.id}`}
                        inputMode="numeric"
                        value={previsoes[caso.id] ?? ""}
                        disabled={resultados !== null}
                        onChange={(evento) =>
                          setPrevisoes((atual) => ({ ...atual, [caso.id]: evento.target.value }))
                        }
                        placeholder="?"
                      />
                    </td>
                    <td>
                      {resultado ? (
                        <span className={certo ? "resultado resultado--certo" : "resultado resultado--errado"}>
                          <span aria-hidden="true">{certo ? "✓" : "✗"}</span>{" "}
                          {resultado.status === "ok" ? resultado.output.join(" ") : "erro"}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="previsao__acoes">
            {resultados === null ? (
              <button type="button" className="btn btn--primary" onClick={conferir}>
                Conferir previsões e executar
              </button>
            ) : (
              <>
                <p className={acertos === desafio.casos.length ? "alerta alerta--ok" : "alerta"} role="status">
                  {acertos === desafio.casos.length
                    ? "Todas as previsões bateram com a execução."
                    : `Você acertou ${acertos} de ${desafio.casos.length} previsões. Compare a saída real com a sua e abra o passo a passo para ver onde o valor de soma mudou.`}
                </p>
                <button type="button" className="btn" onClick={refazer}>
                  Refazer previsões
                </button>
              </>
            )}
          </div>

          <div className="dicas">
            {desafio.dicas.slice(0, dicasVisiveis).map((dica, posicao) => (
              <p key={dica} className="dica">
                <strong>Dica {posicao + 1}.</strong> {dica}
              </p>
            ))}
            <button
              type="button"
              className="link"
              onClick={() => setDicasVisiveis((atual) => Math.min(atual + 1, desafio.dicas.length))}
              disabled={dicasVisiveis >= desafio.dicas.length}
            >
              {dicasVisiveis === 0 ? "Preciso de uma dica" : "Próxima dica"}
            </button>
          </div>
        </section>
      </div>

      <section className="card execucao" aria-labelledby="titulo-execucao">
        <div className="card__top">
          <h2 id="titulo-execucao">2. Confira na execução</h2>
          {resultados && (
            <div className="casos" role="group" aria-label="Caso em exibição">
              {desafio.casos.map((caso) => (
                <button
                  key={caso.id}
                  type="button"
                  className={`btn btn--chip${caso.id === casoAtivo ? " btn--chip-ativo" : ""}`}
                  aria-pressed={caso.id === casoAtivo}
                  onClick={() => setCasoAtivo(caso.id)}
                >
                  {Object.entries(caso.entrada)
                    .map(([nome, valor]) => `${nome} = ${valor}`)
                    .join(", ")}
                </button>
              ))}
            </div>
          )}
        </div>
        {trace ? (
          <Player trace={trace} player={player} cartao={false} />
        ) : (
          <p className="muted">
            A execução aparece aqui depois que você conferir as previsões.
          </p>
        )}
      </section>
    </div>
  );
}
