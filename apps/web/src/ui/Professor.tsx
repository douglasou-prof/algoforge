import { useState, type ChangeEvent } from "react";
import { BUGS } from "../content/bugs";
import {
  agregarTurma,
  carregarFichas,
  fichasExemplo,
  gerarCsv,
  mesclarFichas,
  parseFicha,
  salvarFichas,
  type Ficha,
} from "../lib/progresso";
import { baixarArquivo } from "./arquivo";
import { ProfessorOnline } from "./ProfessorOnline";

const BUGS_RESUMO = BUGS.map((bug) => ({ id: bug.id, titulo: bug.titulo }));

function lerArquivo(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result ?? ""));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsText(arquivo);
  });
}

function formatarData(iso: string | null): string {
  if (!iso) return "—";
  const data = new Date(iso);
  return Number.isNaN(data.getTime())
    ? "—"
    : data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function Professor() {
  const [fichas, setFichas] = useState<Ficha[]>(() => carregarFichas());
  const [turma, setTurma] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const resumo = agregarTurma(fichas, BUGS_RESUMO, turma);

  function aplicar(novas: Ficha[], texto: string) {
    const proximas = mesclarFichas(fichas, novas);
    setFichas(proximas);
    salvarFichas(proximas);
    setMensagem(texto);
  }

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(evento.target.files ?? []);
    if (arquivos.length === 0) return;
    const lidas: Ficha[] = [];
    let invalidas = 0;
    for (const arquivo of arquivos) {
      const ficha = parseFicha(await lerArquivo(arquivo));
      if (ficha) lidas.push(ficha);
      else invalidas += 1;
    }
    evento.target.value = "";
    if (lidas.length === 0) {
      setMensagem(
        invalidas === 1
          ? "O arquivo não é uma ficha válida do AlgoForge."
          : "Nenhum dos arquivos é uma ficha válida do AlgoForge.",
      );
      return;
    }
    const sufixo = invalidas > 0 ? ` ${invalidas} arquivo(s) inválido(s) foram ignorados.` : "";
    aplicar(
      lidas,
      `${lidas.length} ${lidas.length === 1 ? "ficha importada" : "fichas importadas"}.${sufixo}`,
    );
  }

  function carregarExemplo() {
    aplicar(fichasExemplo(), "Três fichas de demonstração carregadas.");
  }

  function limparFichas() {
    setFichas([]);
    salvarFichas([]);
    setConfirmando(false);
    setMensagem("Fichas removidas deste navegador.");
  }

  function baixarCsv() {
    const conteudo = gerarCsv(resumo.linhas);
    const baixou = baixarArquivo(
      `algoforge-turma${turma ? `-${turma.toLowerCase()}` : ""}.csv`,
      `\ufeff${conteudo}`,
      "text/csv;charset=utf-8",
    );
    setMensagem(
      baixou ? "CSV baixado." : "O download não está disponível neste navegador.",
    );
  }

  return (
    <div className="tela-professor">
      <ProfessorOnline />

      <div className="divisor" role="presentation">
        <span>Modo offline · fichas JSON</span>
      </div>

      <section className="card">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Painel do professor · modo offline</p>
            <h2>Acompanhe a turma pelas fichas</h2>
          </div>
          <span className="pill">sem servidor</span>
        </div>
        <p>
          Sem turma online, o painel lê as fichas JSON exportadas pelos estudantes na tela “Meu
          progresso”. Não há nome completo, e-mail nem identificador de dispositivo. Use este modo
          quando a turma ainda não tiver código ou quando a internet faltar.
        </p>
        <div className="professor__controles">
          <div>
            <label className="campo-arquivo">
              <span className="campo-arquivo__rotulo">Importar fichas (JSON)</span>
              <span className="btn campo-arquivo__botao">Selecionar fichas JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                multiple
                aria-label="Importar fichas (JSON)"
                onChange={importar}
              />
            </label>
            <p className="muted">É possível selecionar várias fichas de uma vez.</p>
          </div>
          <div className="professor__acoes">
            <button type="button" className="btn" onClick={carregarExemplo}>
              Carregar fichas de exemplo
            </button>
            {confirmando ? (
              <>
                <button type="button" className="btn btn--perigo" onClick={limparFichas}>
                  Sim, remover
                </button>
                <button type="button" className="btn" onClick={() => setConfirmando(false)}>
                  Cancelar
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmando(true)}
                disabled={fichas.length === 0}
              >
                Limpar fichas
              </button>
            )}
          </div>
        </div>
        {mensagem && (
          <p className="alerta" role="status">
            {mensagem}
          </p>
        )}
      </section>

      <div className="professor__numeros">
        <section className="card numero">
          <span>Estudantes</span>
          <strong>{resumo.alunos}</strong>
        </section>
        <section className="card numero">
          <span>Média de atividades</span>
          <strong>{resumo.mediaConcluidas.toFixed(1)} de 5</strong>
        </section>
        <section className="card numero">
          <span>Acerto na previsão</span>
          <strong>{Math.round(resumo.taxaPrevisao * 100)}%</strong>
        </section>
        <section className="card numero">
          <span>Dicas usadas</span>
          <strong>{resumo.dicas}</strong>
        </section>
      </div>

      <section className="card" aria-labelledby="titulo-bugs-turma">
        <div className="card__top">
          <h2 id="titulo-bugs-turma">Resolução dos bugs</h2>
          <span className="pill pill--suave">fichas filtradas</span>
        </div>
        {resumo.alunos === 0 ? (
          <p className="muted">Importe fichas para ver a taxa de resolução de cada bug.</p>
        ) : (
          <ul className="barras">
            {resumo.bugs.map((bug) => {
              const taxa = bug.total > 0 ? Math.round((bug.resolvidos / bug.total) * 100) : 0;
              return (
                <li key={bug.id}>
                  <div className="barras__topo">
                    <span>{bug.titulo}</span>
                    <span>
                      {bug.resolvidos} de {bug.total} · {taxa}%
                    </span>
                  </div>
                  <div
                    className="barra barra--fina"
                    role="progressbar"
                    aria-label={`Resolução de ${bug.titulo}`}
                    aria-valuemin={0}
                    aria-valuemax={bug.total}
                    aria-valuenow={bug.resolvidos}
                  >
                    <span style={{ width: `${taxa}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="titulo-turma">
        <div className="card__top">
          <h2 id="titulo-turma">Estudantes</h2>
          <div className="professor__filtro">
            <label htmlFor="filtro-turma">Filtrar por turma</label>
            <input
              id="filtro-turma"
              value={turma}
              placeholder="ex.: INFO1A"
              maxLength={12}
              onChange={(evento) => setTurma(evento.target.value.toUpperCase())}
            />
            <button
              type="button"
              className="btn"
              onClick={baixarCsv}
              disabled={resumo.linhas.length === 0}
            >
              Baixar CSV
            </button>
          </div>
        </div>

        {resumo.linhas.length === 0 ? (
          <p className="muted">
            {fichas.length === 0
              ? "Nenhuma ficha importada. Peça aos estudantes para exportar a ficha em “Meu progresso” ou carregue as fichas de exemplo."
              : `Nenhuma ficha da turma ${turma}.`}
          </p>
        ) : (
          <div className="tabela-rolagem">
            <table className="previsao__tabela tabela-turma">
              <thead>
                <tr>
                  <th scope="col">Apelido</th>
                  <th scope="col">Turma</th>
                  <th scope="col">Previsão</th>
                  <th scope="col">Bugs</th>
                  <th scope="col">Atividades</th>
                  <th scope="col">Dicas</th>
                  <th scope="col">Última atividade</th>
                </tr>
              </thead>
              <tbody>
                {resumo.linhas.map((linha) => (
                  <tr key={`${linha.turma}-${linha.apelido}`}>
                    <th scope="row">{linha.apelido}</th>
                    <td>{linha.turma || "—"}</td>
                    <td>
                      {linha.totalPrevisao > 0
                        ? `${linha.acertos}/${linha.totalPrevisao} ${linha.previsaoConcluida ? "✓" : "—"}`
                        : "—"}
                    </td>
                    <td>
                      {linha.bugsResolvidos}/{BUGS.length}
                    </td>
                    <td>
                      {linha.concluidas}/5
                    </td>
                    <td>{linha.dicas}</td>
                    <td>{formatarData(linha.ultimaAtividade)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
