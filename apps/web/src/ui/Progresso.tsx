import { useState } from "react";
import { BUGS } from "../content/bugs";
import { DESAFIOS_PREDICAO } from "../content/predicao";
import { gerarFicha, resumo } from "../lib/progresso";
import { baixarArquivo } from "./arquivo";
import type { Aba } from "./navegacao";
import { useProgresso } from "./progresso-contexto";

interface ProgressoProps {
  onIrPara: (aba: Aba) => void;
}

function nomeDeArquivo(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "estudante"
  );
}

export function Progresso({ onIrPara }: ProgressoProps) {
  const { progresso, atualizar, limpar } = useProgresso();
  const [mensagem, setMensagem] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const r = resumo(progresso, BUGS.length, DESAFIOS_PREDICAO);
  const percentual = r.total > 0 ? Math.round((r.concluidas / r.total) * 100) : 0;
  const identidade = progresso.identidade;
  const podeExportar = identidade.apelido.trim() !== "" && identidade.turma.trim() !== "";

  function exportar() {
    const ficha = gerarFicha(progresso);
    const nome = `algoforge-${nomeDeArquivo(identidade.apelido)}-${nomeDeArquivo(identidade.turma)}.json`;
    const baixou = baixarArquivo(nome, JSON.stringify(ficha, null, 2), "application/json");
    setMensagem(
      baixou
        ? "Ficha baixada. Entregue o arquivo ao professor para aparecer no painel da turma."
        : "O download não está disponível neste navegador.",
    );
  }

  function apagar() {
    limpar();
    setConfirmando(false);
    setMensagem("Progresso apagado deste navegador.");
  }

  return (
    <div className="tela-progresso">
      <section className="card">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Meu progresso · salvo neste navegador</p>
            <h1>Seu caminho no AlgoForge</h1>
          </div>
          <span className="pill">{percentual}% concluído</span>
        </div>
        <p>
          O progresso fica no armazenamento local deste navegador. Para levar o resultado ao
          professor, preencha apelido e turma e exporte a ficha.
        </p>
        <div
          className="barra"
          role="progressbar"
          aria-label="Atividades concluídas"
          aria-valuemin={0}
          aria-valuemax={r.total}
          aria-valuenow={r.concluidas}
        >
          <span style={{ width: `${percentual}%` }} />
        </div>
        <p className="barra__texto">
          {r.concluidas} de {r.total} atividades concluídas · {r.dicas}{" "}
          {r.dicas === 1 ? "dica usada" : "dicas usadas"}
        </p>
      </section>

      <section className="card" aria-labelledby="titulo-identidade">
        <div className="card__top">
          <h2 id="titulo-identidade">Identificação da ficha</h2>
          <span className="pill pill--suave">sem nome completo e sem e-mail</span>
        </div>
        <div className="identidade">
          <label>
            <span>Apelido</span>
            <input
              value={identidade.apelido}
              maxLength={30}
              placeholder="ex.: ana"
              onChange={(evento) =>
                atualizar((atual) => ({
                  ...atual,
                  identidade: { ...atual.identidade, apelido: evento.target.value },
                }))
              }
            />
          </label>
          <label>
            <span>Código da turma</span>
            <input
              value={identidade.turma}
              maxLength={12}
              placeholder="ex.: INFO1A"
              onChange={(evento) =>
                atualizar((atual) => ({
                  ...atual,
                  identidade: {
                    ...atual.identidade,
                    turma: evento.target.value.toUpperCase(),
                  },
                }))
              }
            />
          </label>
        </div>
        <p className="muted">
          O código é definido pelo professor. A ficha não coleta nome completo, e-mail nem
          identificadores de dispositivo.
        </p>
      </section>

      <div className="progresso__grade">
        {DESAFIOS_PREDICAO.map((desafio) => {
          const previsao = progresso.previsao[desafio.id];
          return (
            <section key={desafio.id} className="card atividade">
              <div className="card__top">
                <h2>{desafio.titulo}</h2>
                <span className={previsao?.concluido ? "selo selo--ok" : "selo"}>
                  {previsao?.concluido ? "concluída" : "pendente"}
                </span>
              </div>
              <p className="muted">Desafio de predição · {desafio.dificuldade}</p>
              <p>
                {previsao
                  ? `Melhor resultado: ${previsao.acertos} de ${previsao.total} · ${previsao.tentativas} ${previsao.tentativas === 1 ? "tentativa" : "tentativas"} · ${previsao.dicas} ${previsao.dicas === 1 ? "dica" : "dicas"}`
                  : "Ainda sem tentativas registradas."}
              </p>
              <button type="button" className="btn" onClick={() => onIrPara("desafio")}>
                Abrir desafios
              </button>
            </section>
          );
        })}

        {BUGS.map((bug) => {
          const registro = progresso.bugs[bug.id];
          return (
            <section key={bug.id} className="card atividade">
              <div className="card__top">
                <h2>{bug.titulo}</h2>
                <span className={registro?.concluido ? "selo selo--ok" : "selo"}>
                  {registro?.concluido ? "resolvido" : "pendente"}
                </span>
              </div>
              <p className="muted">Caça aos bugs · {bug.dificuldade}</p>
              <p>
                {registro
                  ? `Diagnósticos: ${registro.diagnosticos} · correções testadas: ${registro.tentativasCorrecao} · dicas:\u00A0${registro.dicas}`
                  : "Ainda sem tentativas registradas."}
              </p>
              <button type="button" className="btn" onClick={() => onIrPara("bugs")}>
                Abrir caça aos bugs
              </button>
            </section>
          );
        })}

        <section className="card atividade">
          <div className="card__top">
            <h2>Laboratório livre</h2>
            <span className="selo">exploração</span>
          </div>
          <p className="muted">Programas próprios</p>
          <p>
            {progresso.laboratorio.execucoes}{" "}
            {progresso.laboratorio.execucoes === 1 ? "execução registrada" : "execuções registradas"}.
          </p>
          <button type="button" className="btn" onClick={() => onIrPara("laboratorio")}>
            Abrir laboratório
          </button>
        </section>
      </div>

      <section className="card" aria-labelledby="titulo-ficha">
        <div className="card__top">
          <h2 id="titulo-ficha">Ficha para o professor</h2>
          <span className="pill pill--suave">arquivo JSON</span>
        </div>
        <p>
          A ficha reúne apelido, turma e o progresso das atividades. Ela é validada no painel e
          pode ser substituída por uma versão mais recente do mesmo estudante.
        </p>
        <div className="acoes">
          <button
            type="button"
            className="btn btn--primary"
            onClick={exportar}
            disabled={!podeExportar}
          >
            Exportar ficha
          </button>
          {!podeExportar && <span className="muted">Preencha apelido e turma para exportar.</span>}
        </div>
        {mensagem && (
          <p className="alerta" role="status">
            {mensagem}
          </p>
        )}
        <div className="acoes">
          {confirmando ? (
            <>
              <span>Apagar todo o progresso deste navegador?</span>
              <button type="button" className="btn btn--perigo" onClick={apagar}>
                Sim, apagar
              </button>
              <button type="button" className="btn" onClick={() => setConfirmando(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirmando(true)}>
              Limpar progresso
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
