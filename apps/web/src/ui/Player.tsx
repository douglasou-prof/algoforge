import type { KeyboardEvent } from "react";
import type { RunResult } from "../lib/interpreter/types";
import { erroAte, formatarValor, passoEm, saidaAte, terminouAte } from "../lib/trace";
import type { PlayerState } from "./usePlayer";

interface PlayerProps {
  trace: RunResult;
  player: PlayerState;
  cartao?: boolean;
}

export function Player({ trace, player, cartao = true }: PlayerProps) {
  const passo = passoEm(trace.events, player.indice);
  const saida = saidaAte(trace.events, player.indice);
  const erro = erroAte(trace.events, player.indice);
  const terminou = terminouAte(trace.events, player.indice);
  const variaveis = passo ? Object.entries(passo.variaveis) : [];

  function aoTeclar(evento: KeyboardEvent<HTMLElement>) {
    if (evento.target instanceof HTMLElement) {
      const editavel = evento.target.closest("input, textarea, select, [contenteditable='true']");
      if (editavel) return;
    }
    if (evento.key === "ArrowRight") {
      evento.preventDefault();
      player.proximo();
    } else if (evento.key === "ArrowLeft") {
      evento.preventDefault();
      player.anterior();
    } else if (evento.key === "Home") {
      evento.preventDefault();
      player.reiniciar();
    } else if (evento.key === "End") {
      evento.preventDefault();
      player.irParaFim();
    }
  }

  return (
    <section
      className={`player${cartao ? " card" : ""}`}
      aria-label="Execução passo a passo"
      tabIndex={0}
      onKeyDown={aoTeclar}
    >
      <div className="card__top">
        <h2>Execução passo a passo</h2>
        <span className="pill">
          passo {player.total === 0 ? 0 : player.indice + 1} de {player.total}
        </span>
      </div>

      <div className="player__controls">
        <button type="button" className="btn" onClick={player.reiniciar} disabled={player.indice === 0}>
          Início
        </button>
        <button type="button" className="btn" onClick={player.anterior} disabled={player.indice === 0}>
          Anterior
        </button>
        <button type="button" className="btn btn--primary" onClick={player.alternar} disabled={player.total < 2}>
          {player.tocando ? "Pausar" : "Reproduzir"}
        </button>
        <button
          type="button"
          className="btn"
          onClick={player.proximo}
          disabled={player.indice >= player.total - 1}
        >
          Próximo
        </button>
        <button
          type="button"
          className="btn"
          onClick={player.irParaFim}
          disabled={player.indice >= player.total - 1}
        >
          Fim
        </button>
        <label className="velocidade">
          <span>Velocidade</span>
          <select
            value={player.intervalo}
            onChange={(evento) => player.definirIntervalo(Number(evento.target.value))}
          >
            <option value={1200}>lenta</option>
            <option value={700}>normal</option>
            <option value={300}>rápida</option>
          </select>
        </label>
      </div>

      <label className="slider">
        <span className="sr-only">Escolher passo</span>
        <input
          type="range"
          min={0}
          max={Math.max(player.total - 1, 0)}
          value={player.indice}
          onChange={(evento) => player.irPara(Number(evento.target.value))}
        />
      </label>

      {passo?.condicao && (
        <p className="condicao">
          A condição <code>{passo.condicao.expressao}</code> é{" "}
          <strong>{passo.condicao.valor ? "verdadeira" : "falsa"}</strong>.
        </p>
      )}

      <div className="player__grid">
        <div>
          <h3>Memória</h3>
          {variaveis.length === 0 ? (
            <p className="muted">Nenhuma variável declarada ainda.</p>
          ) : (
            <table className="variaveis">
              <thead>
                <tr>
                  <th scope="col">Variável</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Valor</th>
                </tr>
              </thead>
              <tbody>
                {variaveis.map(([nome, valor]) => (
                  <tr key={nome} className={valor.tipo === "indefinido" ? "indefinido" : undefined}>
                    <th scope="row">{nome}</th>
                    <td>{valor.tipo}</td>
                    <td>{formatarValor(valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <h3>Saída do programa</h3>
          <div className="saida" aria-live="polite">
            {saida.length === 0 ? (
              <p className="muted">Ainda sem saída.</p>
            ) : (
              <ol>
                {saida.map((linha, posicao) => (
                  <li key={posicao}>
                    <code>{linha}</code>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {erro && (
            <p className="alerta alerta--erro" role="alert">
              Linha {erro.linha}: {erro.mensagem}
            </p>
          )}
          {terminou && !erro && <p className="alerta alerta--ok">Execução concluída sem erros.</p>}
        </div>
      </div>
      <p className="dica-teclado">
        Use as setas esquerda e direita para navegar, Home para voltar ao início e End para ir ao fim.
      </p>
    </section>
  );
}
