import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  baixarCsvTurma,
  carregarCodigoProfessor,
  carregarPainelOnline,
  criarTurmaOnline,
  encerrarTurma,
  entrarProfessor,
  normalizarCodigo,
  salvarCodigoProfessor,
  sairProfessor,
  type PainelOnline as DadosPainel,
} from "../lib/turma";
import { baixarArquivo } from "./arquivo";

/** Intervalo da atualização automática do painel. */
export const INTERVALO_PAINEL_MS = 5000;

function dataHora(iso: string | null): string {
  if (!iso) return "—";
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "—" : data.toLocaleString("pt-BR");
}

export function ProfessorOnline() {
  const [codigo, setCodigo] = useState(() => carregarCodigoProfessor());
  const [painel, setPainel] = useState<DadosPainel | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [criada, setCriada] = useState<{ codigo: string; pin: string } | null>(null);
  const [confirmandoEncerrar, setConfirmandoEncerrar] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [automatico, setAutomatico] = useState(true);
  const [falhaSync, setFalhaSync] = useState("");
  const emAndamento = useRef(false);

  const carregar = useCallback(async (alvo: string, silencioso = false) => {
    if (emAndamento.current) return false;
    emAndamento.current = true;
    if (!silencioso) {
      setCarregando(true);
      setErro("");
    }
    try {
      const dados = await carregarPainelOnline(alvo);
      setPainel(dados);
      setMensagem("");
      setFalhaSync("");
      setCodigo(alvo);
      salvarCodigoProfessor(alvo);
      return true;
    } catch (falha) {
      const status = (falha as { status?: number }).status;
      const texto = falha instanceof Error ? falha.message : "Não foi possível carregar o painel.";
      if (status === 401) {
        setPainel(null);
        setFalhaSync("");
        salvarCodigoProfessor("");
        setCodigo("");
        setErro("A sessão expirou. Entre de novo com o código da turma e o PIN.");
      } else if (silencioso) {
        // Mantém o último painel na tela e tenta de novo no próximo ciclo.
        setFalhaSync(texto);
      } else {
        setErro(texto);
      }
      return false;
    } finally {
      emAndamento.current = false;
      if (!silencioso) setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (!painel || !codigo || !automatico) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      void carregar(codigo, true);
    }, INTERVALO_PAINEL_MS);
    return () => window.clearInterval(id);
  }, [painel, codigo, automatico, carregar]);

  // Ao voltar para a aba, atualiza na hora em vez de esperar o próximo ciclo.
  useEffect(() => {
    if (!painel || !codigo || !automatico) return;
    function aoFicarVisivel() {
      if (document.visibilityState === "visible") void carregar(codigo, true);
    }
    document.addEventListener("visibilitychange", aoFicarVisivel);
    return () => document.removeEventListener("visibilitychange", aoFicarVisivel);
  }, [painel, codigo, automatico, carregar]);

  useEffect(() => {
    const salvo = carregarCodigoProfessor();
    if (salvo) void carregar(salvo);
  }, [carregar]);

  async function criar() {
    setErro("");
    setMensagem("");
    setCarregando(true);
    try {
      const nova = await criarTurmaOnline();
      setCriada({ codigo: nova.codigo, pin: nova.pin });
      setMensagem("Turma criada. Anote o código e o PIN: o PIN não aparece de novo.");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível criar a turma.");
    } finally {
      setCarregando(false);
    }
  }

  async function abrirPainel() {
    if (!criada) return;
    await carregar(criada.codigo);
  }

  async function baixarCsv() {
    if (!codigo) return;
    try {
      const csv = await baixarCsvTurma(codigo);
      const baixou = baixarArquivo(`algoforge-turma-${codigo.toLowerCase()}.csv`, csv, "text/csv;charset=utf-8");
      setMensagem(baixou ? "CSV baixado." : "O download não está disponível neste navegador.");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível baixar o CSV.");
    }
  }

  async function sair() {
    try {
      await sairProfessor(codigo);
    } catch {
      // O cookie também expira sozinho; o painel local já foi limpo.
    }
    salvarCodigoProfessor("");
    setCodigo("");
    setPainel(null);
    setFalhaSync("");
    setMensagem("Você saiu do painel da turma.");
  }

  async function excluir() {
    try {
      await encerrarTurma(codigo);
      salvarCodigoProfessor("");
      setCodigo("");
      setPainel(null);
      setFalhaSync("");
      setConfirmandoEncerrar(false);
      setMensagem("Turma encerrada e dados apagados.");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível encerrar a turma.");
    }
  }

  const linhas = painel
    ? painel.linhas.filter((linha) =>
        filtro.trim() === "" ? true : linha.apelido.toLowerCase().includes(filtro.trim().toLowerCase()),
      )
    : [];

  return (
    <div className="professor__online">
      <section className="card" aria-labelledby="titulo-online">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Painel do professor · modo turma</p>
            <h1 id="titulo-online">Acompanhe a turma online</h1>
          </div>
          <span className="pill">{painel ? `turma ${codigo}` : "sem turma aberta"}</span>
        </div>
        <p>
          Crie uma turma para receber o progresso dos estudantes, sem trocar arquivos. O estudante
          entra com o código de 6 caracteres e um apelido; o professor usa o PIN de 6 dígitos. Com o
          painel aberto, os dados se atualizam sozinhos a cada 5 segundos.
        </p>

        {!painel && (
          <div className="professor__online-grade">
            <div>
              <h2>Criar uma turma</h2>
              <p className="muted">
                O código e o PIN aparecem uma única vez. Anote ou projete na tela antes de fechar.
              </p>
              <button type="button" className="btn btn--primary" onClick={() => void criar()} disabled={carregando}>
                Criar turma
              </button>
              {criada && (
                <div className="turma__credenciais">
                  <div>
                    <span>Código da turma</span>
                    <strong>{criada.codigo}</strong>
                  </div>
                  <div>
                    <span>PIN do professor</span>
                    <strong>{criada.pin}</strong>
                  </div>
                  <button type="button" className="btn" onClick={() => void abrirPainel()}>
                    Abrir painel desta turma
                  </button>
                </div>
              )}
            </div>

            <form
              className="turma__form"
              onSubmit={async (evento: FormEvent<HTMLFormElement>) => {
                evento.preventDefault();
                const dados = new FormData(evento.currentTarget);
                const alvo = normalizarCodigo(String(dados.get("codigo") ?? ""));
                const pin = String(dados.get("pin") ?? "").replace(/\D/g, "").slice(0, 6);
                setErro("");
                setCarregando(true);
                try {
                  await entrarProfessor(alvo, pin);
                  await carregar(alvo);
                } catch (falha) {
                  setErro(falha instanceof Error ? falha.message : "Não foi possível entrar.");
                } finally {
                  setCarregando(false);
                }
              }}
            >
              <h2>Entrar em uma turma</h2>
              <label>
                <span>Código da turma</span>
                <input name="codigo" placeholder="ex.: K7M2QX" maxLength={6} required />
              </label>
              <label>
                <span>PIN do professor</span>
                <input
                  name="pin"
                  type="password"
                  inputMode="numeric"
                  placeholder="6 dígitos"
                  maxLength={6}
                  required
                />
              </label>
              <button type="submit" className="btn" disabled={carregando}>
                Entrar no painel
              </button>
            </form>
          </div>
        )}

        {erro && (
          <p className="alerta alerta--erro" role="alert">
            {erro}
          </p>
        )}
        {mensagem && (
          <p className="alerta" role="status">
            {mensagem}
          </p>
        )}
      </section>

      {painel && (
        <>
          <div className="professor__acoes">
            <button type="button" className="btn" onClick={() => void carregar(codigo)} disabled={carregando}>
              {carregando ? "Atualizando..." : "Atualizar painel"}
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={automatico}
              onClick={() => setAutomatico((ligado) => !ligado)}
            >
              {automatico ? "Pausar atualização automática" : "Retomar atualização automática"}
            </button>
            <button type="button" className="btn" onClick={() => void baixarCsv()}>
              Baixar CSV
            </button>
            <button type="button" className="btn" onClick={() => void sair()}>
              Sair do painel
            </button>
            {confirmandoEncerrar ? (
              <>
                <span>Encerrar a turma e apagar os dados?</span>
                <button type="button" className="btn btn--perigo" onClick={() => void excluir()}>
                  Sim, encerrar
                </button>
                <button type="button" className="btn" onClick={() => setConfirmandoEncerrar(false)}>
                  Cancelar
                </button>
              </>
            ) : (
              <button type="button" className="btn" onClick={() => setConfirmandoEncerrar(true)}>
                Encerrar turma
              </button>
            )}
          </div>

          <p className={falhaSync ? "alerta alerta--erro" : "muted"} role="status" aria-live="polite">
            {falhaSync
              ? `Sem conexão com o servidor (${falhaSync}). Mostrando o último painel e tentando de novo.`
              : automatico
                ? "Atualização automática ligada: a cada 5 segundos, e ao voltar para esta aba."
                : "Atualização automática pausada. Use “Atualizar painel” quando quiser."}
          </p>

          <div className="professor__numeros">
            <section className="card numero">
              <span>Estudantes</span>
              <strong>{painel.alunos}</strong>
            </section>
            <section className="card numero">
              <span>Média de atividades</span>
              <strong>{painel.mediaConcluidas.toFixed(1)} de 5</strong>
            </section>
            <section className="card numero">
              <span>Acerto na previsão</span>
              <strong>{Math.round(painel.taxaPrevisao * 100)}%</strong>
            </section>
            <section className="card numero">
              <span>Dicas usadas</span>
              <strong>{painel.dicas}</strong>
            </section>
          </div>

          <section className="card" aria-labelledby="titulo-bugs-online">
            <div className="card__top">
              <h2 id="titulo-bugs-online">Resolução dos bugs</h2>
              <span className="pill pill--suave">atualizado em {dataHora(painel.geradoEm)}</span>
            </div>
            {painel.alunos === 0 ? (
              <p className="muted">Nenhum estudante entrou nesta turma ainda.</p>
            ) : (
              <ul className="barras">
                {painel.bugs.map((bug) => {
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

          <section className="card" aria-labelledby="titulo-estudantes-online">
            <div className="card__top">
              <h2 id="titulo-estudantes-online">Estudantes</h2>
              <div className="professor__filtro">
                <label htmlFor="filtro-apelido">Buscar apelido</label>
                <input
                  id="filtro-apelido"
                  value={filtro}
                  placeholder="ex.: ana"
                  maxLength={30}
                  onChange={(evento) => setFiltro(evento.target.value)}
                />
              </div>
            </div>
            {painel.linhas.length === 0 ? (
              <p className="muted">
                Peça aos estudantes para abrir a aba “Turma” e entrar com o código {codigo}.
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
                    {linhas.map((linha) => (
                      <tr key={linha.apelido}>
                        <th scope="row">{linha.apelido}</th>
                        <td>{linha.turma || "—"}</td>
                        <td>
                          {linha.totalPrevisao > 0
                            ? `${linha.acertos}/${linha.totalPrevisao} ${linha.previsaoConcluida ? "✓" : "—"}`
                            : "—"}
                        </td>
                        <td>
                          {linha.bugsResolvidos}/{painel.bugs.length}
                        </td>
                        <td>{linha.concluidas}/5</td>
                        <td>{linha.dicas}</td>
                        <td>{dataHora(linha.ultimaAtividade)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {painel.linhas.length > 0 && linhas.length === 0 && (
              <p className="muted">Nenhum apelido combina com “{filtro}”.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
