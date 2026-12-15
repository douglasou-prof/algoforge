import { useState } from "react";
import { BUGS, type Bug } from "../content/bugs";
import { run } from "../lib/interpreter";
import type { RunResult } from "../lib/interpreter/types";
import { registroBugInicial, type RegistroBug } from "../lib/progresso";
import { normalizarSaida, passoEm } from "../lib/trace";
import { CodeView } from "./CodeView";
import { Player } from "./Player";
import { useProgresso } from "./progresso-contexto";
import { usePlayer } from "./usePlayer";

interface ResultadoCaso {
  id: string;
  descricao: string;
  esperado: string;
  obtido: string;
  ok: boolean;
}

function executarCaso(bug: Bug, codigo: string, casoId: string, limite?: number): RunResult {
  const caso = bug.casos.find((item) => item.id === casoId) ?? bug.casos[0];
  return run(codigo, { inputs: caso.entrada, stepLimit: limite });
}

function rotuloEntrada(bug: Bug): string {
  const caso = bug.casos.find((item) => item.id === bug.casoRevelador) ?? bug.casos[0];
  const partes = Object.entries(caso.entrada).map(([nome, valor]) => `${nome} = ${valor}`);
  return partes.length > 0 ? partes.join(", ") : "os valores fixos do programa";
}

interface BugPanelProps {
  bug: Bug;
  numero: number;
  total: number;
  onProximo: () => void;
}

function BugPanel({ bug, numero, total, onProximo }: BugPanelProps) {
  const { progresso, atualizar } = useProgresso();
  const registro = progresso.bugs[bug.id];
  const [linha, setLinha] = useState<number | null>(null);
  const [causa, setCausa] = useState<string | null>(null);
  const [diagnostico, setDiagnostico] = useState<"certo" | "errado" | null>(null);
  const [tentativas, setTentativas] = useState(0);
  const [dicasVisiveis, setDicasVisiveis] = useState(registro?.dicas ?? 0);
  const [investigacao, setInvestigacao] = useState<RunResult | null>(null);
  const [correcao, setCorrecao] = useState(bug.programa);
  const [resultados, setResultados] = useState<ResultadoCaso[] | null>(null);

  const player = usePlayer(investigacao?.events.length ?? 0, investigacao);
  const passo = investigacao ? passoEm(investigacao.events, player.indice) : undefined;
  const aprovado = resultados !== null && resultados.every((item) => item.ok);
  const falhas = resultados ? resultados.filter((item) => !item.ok).length : 0;

  function registrar(parcial: Partial<RegistroBug>) {
    atualizar((atual) => {
      const existente = atual.bugs[bug.id] ?? registroBugInicial();
      return {
        ...atual,
        bugs: { ...atual.bugs, [bug.id]: { ...existente, ...parcial } },
      };
    });
  }

  function investigar() {
    setInvestigacao(executarCaso(bug, bug.programa, bug.casoRevelador, bug.limiteInvestigacao));
  }

  function selecionarLinha(nova: number) {
    setLinha(nova);
    setDiagnostico(null);
  }

  function conferirDiagnostico() {
    if (linha === null || causa === null) return;
    setTentativas((atual) => atual + 1);
    const certo = linha === bug.linhaSuspeita && causa === bug.causaCorreta;
    setDiagnostico(certo ? "certo" : "errado");
    atualizar((atual) => {
      const existente = atual.bugs[bug.id] ?? registroBugInicial();
      return {
        ...atual,
        bugs: {
          ...atual.bugs,
          [bug.id]: {
            ...existente,
            diagnosticos: existente.diagnosticos + 1,
            dicas: dicasVisiveis,
            atualizadoEm: new Date().toISOString(),
          },
        },
      };
    });
  }

  function mostrarDica() {
    const proximo = Math.min(dicasVisiveis + 1, bug.dicas.length);
    setDicasVisiveis(proximo);
    registrar({ dicas: proximo });
  }

  function testarCorrecao() {
    const proximos = bug.casos.map((caso) => {
      const resultado = run(correcao, { inputs: caso.entrada });
      const obtido =
        resultado.status === "ok"
          ? resultado.output.join(" ")
          : resultado.error
            ? `erro: ${resultado.error.mensagem}`
            : "sem saída";
      return {
        id: caso.id,
        descricao: caso.descricao,
        esperado: caso.saidaEsperada,
        obtido,
        ok:
          resultado.status === "ok" &&
          normalizarSaida(resultado.output.join(" ")) === normalizarSaida(caso.saidaEsperada),
      };
    });
    setResultados(proximos);
    const aprovadoAgora = proximos.every((item) => item.ok);
    atualizar((atual) => {
      const existente = atual.bugs[bug.id] ?? registroBugInicial();
      return {
        ...atual,
        bugs: {
          ...atual.bugs,
          [bug.id]: {
            ...existente,
            tentativasCorrecao: existente.tentativasCorrecao + 1,
            concluido: existente.concluido || aprovadoAgora,
            dicas: dicasVisiveis,
            atualizadoEm: new Date().toISOString(),
          },
        },
      };
    });
  }

  return (
    <>
      <section className="card">
        <div className="card__top">
          <div>
            <p className="sobrelinha">
              Bug {numero} de {total} · módulo {bug.modulo}
            </p>
            <h1>{bug.titulo}</h1>
          </div>
          <div className="pills">
            {registro?.concluido && <span className="pill pill--ok">resolvido</span>}
            <span className="pill">{bug.dificuldade}</span>
          </div>
        </div>
        <p>{bug.enunciado}</p>
        <p className="contexto">{bug.contexto}</p>
        <ul className="chips" aria-label="Informações do bug">
          <li>{bug.casos.length} caso(s) de teste</li>
          <li>diagnóstico + correção</li>
          <li>objetivos {bug.objetivos.join(", ")}</li>
        </ul>
        {registro && (registro.diagnosticos > 0 || registro.concluido) && (
          <p className="registro" aria-live="polite">
            Diagnósticos: {registro.diagnosticos} · correções testadas: {registro.tentativasCorrecao}{" "}
            · dicas: {registro.dicas}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="titulo-investigar">
        <div className="card__top">
          <h2 id="titulo-investigar">1. Execute o programa como está</h2>
          <span className="pill pill--suave">entrada: {rotuloEntrada(bug)}</span>
        </div>
        <p>
          Rode o programa sem alterar nada e use a memória e a saída para descobrir onde o defeito
          aparece. O erro nem sempre é visível: às vezes o programa termina com o valor errado.
        </p>
        <button type="button" className="btn btn--primary" onClick={investigar}>
          {investigacao ? "Executar de novo" : "Executar como está"}
        </button>
      </section>

      {investigacao && <Player trace={investigacao} player={player} />}

      <section className="card" aria-labelledby="titulo-diagnostico">
        <div className="card__top">
          <h2 id="titulo-diagnostico">2. Aponte a linha e a causa</h2>
          <span className="pill pill--suave">
            {linha === null ? "nenhuma linha marcada" : `linha ${linha} marcada`}
          </span>
        </div>
        <div className="duas-colunas">
          <div>
            <CodeView
              codigo={bug.programa}
              linhaAtual={passo?.linha}
              linhaSelecionada={linha ?? undefined}
              onSelecionarLinha={selecionarLinha}
              titulo="Programa com defeito"
            />
            <p className="legenda">
              Clique na linha que provoca o problema. A linha que acabou de executar fica destacada
              em azul; a sua marcação fica em amarelo.
            </p>
          </div>

          <div className="diagnostico">
            <fieldset>
              <legend>Qual é a causa do defeito?</legend>
              <div className="diagnostico__causas">
                {bug.causas.map((opcao) => (
                  <label key={opcao.id} className="diagnostico__opcao">
                    <input
                      type="radio"
                      name={`causa-${bug.id}`}
                      value={opcao.id}
                      checked={causa === opcao.id}
                      onChange={() => {
                        setCausa(opcao.id);
                        setDiagnostico(null);
                      }}
                    />
                    <span>{opcao.texto}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              className="btn btn--primary"
              onClick={conferirDiagnostico}
              disabled={linha === null || causa === null}
            >
              Conferir diagnóstico
            </button>

            {diagnostico === "errado" && (
              <p className="alerta alerta--erro" role="alert">
                {linha !== bug.linhaSuspeita
                  ? `A linha ${linha} não é a que provoca o defeito. Releia a execução e marque outra linha.`
                  : "A linha está certa, mas a causa escolhida não explica o defeito."}
              </p>
            )}
            {diagnostico === "certo" && (
              <p className="alerta alerta--ok" role="status">
                Diagnóstico correto. Agora corrija o programa na etapa 3.
              </p>
            )}

            <div className="dicas">
              {bug.dicas.slice(0, dicasVisiveis).map((dica, posicao) => (
                <p key={dica} className="dica">
                  <strong>Dica {posicao + 1}.</strong> {dica}
                </p>
              ))}
              <button
                type="button"
                className="link"
                onClick={mostrarDica}
                disabled={dicasVisiveis >= bug.dicas.length}
              >
                {dicasVisiveis === 0 ? "Preciso de uma dica" : "Próxima dica"}
              </button>
              {tentativas > 0 && (
                <p className="muted">
                  {tentativas === 1 ? "1 tentativa de diagnóstico." : `${tentativas} tentativas de diagnóstico.`}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section
        className={`card${diagnostico === "certo" ? "" : " card--bloqueado"}`}
        aria-labelledby="titulo-corrigir"
      >
        <div className="card__top">
          <h2 id="titulo-corrigir">3. Corrija e teste</h2>
          <span className="pill pill--suave">validação por casos de teste</span>
        </div>
        {diagnostico !== "certo" ? (
          <p className="muted">
            Conclua o diagnóstico correto para liberar o editor de correção.
          </p>
        ) : (
          <>
            <div className="lab__editor">
              <label htmlFor={`correcao-${bug.id}`}>Programa corrigido</label>
              <textarea
                id={`correcao-${bug.id}`}
                value={correcao}
                spellCheck={false}
                rows={16}
                onChange={(evento) => {
                  setCorrecao(evento.target.value);
                  setResultados(null);
                }}
              />
              <p className="contador">{correcao.replace(/\n$/, "").split("\n").length} linhas</p>
            </div>

            <div className="previsao__acoes">
              <button type="button" className="btn btn--primary" onClick={testarCorrecao}>
                Testar correção
              </button>
            </div>

            {resultados && (
              <>
                <table className="previsao__tabela">
                  <thead>
                    <tr>
                      <th scope="col">Caso</th>
                      <th scope="col">Esperado</th>
                      <th scope="col">Obtido</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultados.map((item) => (
                      <tr key={item.id}>
                        <th scope="row">{item.descricao}</th>
                        <td>{item.esperado}</td>
                        <td>
                          <span
                            className={item.ok ? "resultado resultado--certo" : "resultado resultado--errado"}
                          >
                            <span aria-hidden="true">{item.ok ? "✓" : "✗"}</span> {item.obtido}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {aprovado ? (
                  <p className="alerta alerta--ok" role="status">
                    Correção aprovada: os {resultados.length} casos passaram.
                  </p>
                ) : (
                  <p className="alerta alerta--erro" role="alert">
                    A correção ainda falha em {falhas} de {resultados.length} casos. Compare o valor
                    esperado com o obtido e ajuste o programa.
                  </p>
                )}
              </>
            )}

            {aprovado && (
              <>
                <p>{bug.explicacao}</p>
                <details className="solucao">
                  <summary>Ver uma solução de referência</summary>
                  <pre>{bug.correcao}</pre>
                </details>
                <button type="button" className="btn btn--primary" onClick={onProximo}>
                  {numero < total ? "Próximo bug" : "Voltar ao primeiro bug"}
                </button>
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}

export function Cacador() {
  const [indice, setIndice] = useState(0);
  const { progresso } = useProgresso();
  const bug = BUGS[indice];

  return (
    <div className="tela-bugs">
      <section className="card">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Caça aos bugs · clínica de código</p>
            <h1>Encontre o defeito antes de corrigir</h1>
          </div>
          <span className="pill">4 defeitos clássicos</span>
        </div>
        <p>
          Cada programa tem um erro de lógica que pode passar despercebido. Execute, observe a
          memória, marque a linha, escolha a causa e só então edite o código. A correção é validada
          por casos de teste, não por comparação com um gabarito de texto.
        </p>
        <div className="bugs__abas" role="tablist" aria-label="Bugs disponíveis">
          {BUGS.map((item, posicao) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={posicao === indice}
              aria-label={`Bug ${posicao + 1}: ${item.titulo}`}
              className={`btn btn--chip${posicao === indice ? " btn--chip-ativo" : ""}`}
              onClick={() => setIndice(posicao)}
            >
              {posicao + 1}. {item.titulo}
              {progresso.bugs[item.id]?.concluido && (
                <span className="marca-concluido" aria-hidden="true">
                  {" "}
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      <BugPanel
        key={bug.id}
        bug={bug}
        numero={indice + 1}
        total={BUGS.length}
        onProximo={() => setIndice((atual) => (atual + 1) % BUGS.length)}
      />
    </div>
  );
}
