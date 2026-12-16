import { useState } from "react";
import { BUGS } from "../content/bugs";
import { resumo } from "../lib/progresso";
import { DESAFIOS_PREDICAO } from "../content/predicao";
import { Cacador } from "./Cacador";
import { Desafio } from "./Desafio";
import { Lab } from "./Lab";
import { ABAS, type Aba } from "./navegacao";
import { Professor } from "./Professor";
import { Progresso } from "./Progresso";
import { ProgressoProvider, useProgresso } from "./progresso-contexto";
import { Turma } from "./Turma";
import { SobreOva } from "./SobreOva";
import { TurmaProvider } from "./turma-contexto";

export function App() {
  return (
    <ProgressoProvider>
      <TurmaProvider>
        <Aplicativo />
      </TurmaProvider>
    </ProgressoProvider>
  );
}

function Aplicativo() {
  const [aba, setAba] = useState<Aba>("desafio");
  const { progresso } = useProgresso();
  const resumoAtual = resumo(progresso, BUGS.length, DESAFIOS_PREDICAO);

  return (
    <div className="app">
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <div className="marca">
          <span className="marca__simbolo" aria-hidden="true">
            {"{}"}
          </span>
          <div>
            <strong>AlgoForge</strong>
            <span>Fábrica de lógica e depuração · OVA 41 · IFPR Campus Assis Chateaubriand</span>
          </div>
        </div>
        <nav aria-label="Seções">
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="aba"
              aria-current={aba === item.id ? "page" : undefined}
              onClick={() => setAba(item.id)}
            >
              {item.rotulo}
              {item.id === "progresso" && (
                <span className="aba__contador" aria-hidden="true">
                  {resumoAtual.concluidas}/{resumoAtual.total}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main id="conteudo" className="conteudo">
        {aba === "desafio" && <Desafio />}
        {aba === "bugs" && <Cacador />}
        {aba === "laboratorio" && <Lab />}
        {aba === "progresso" && <Progresso onIrPara={setAba} />}
        {aba === "turma" && <Turma />}
        {aba === "professor" && <Professor />}
      </main>

      <footer className="rodape">
        <SobreOva />
        <p>
          O progresso fica neste navegador e pode seguir para a turma online ou para uma ficha
          JSON.
        </p>
      </footer>
    </div>
  );
}
