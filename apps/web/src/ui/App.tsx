import { useState } from "react";
import { Cacador } from "./Cacador";
import { Desafio } from "./Desafio";
import { Lab } from "./Lab";

type Aba = "desafio" | "bugs" | "laboratorio";

export function App() {
  const [aba, setAba] = useState<Aba>("desafio");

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
            <span>Fábrica de lógica e depuração</span>
          </div>
        </div>
        <nav aria-label="Seções">
          <button
            type="button"
            className="aba"
            aria-current={aba === "desafio" ? "page" : undefined}
            onClick={() => setAba("desafio")}
          >
            Desafio
          </button>
          <button
            type="button"
            className="aba"
            aria-current={aba === "bugs" ? "page" : undefined}
            onClick={() => setAba("bugs")}
          >
            Caça aos bugs
          </button>
          <button
            type="button"
            className="aba"
            aria-current={aba === "laboratorio" ? "page" : undefined}
            onClick={() => setAba("laboratorio")}
          >
            Laboratório
          </button>
        </nav>
      </header>

      <main id="conteudo" className="conteudo">
        {aba === "desafio" ? <Desafio /> : aba === "bugs" ? <Cacador /> : <Lab />}
      </main>

      <footer className="rodape">
        <p>
          AlgoForge · protótipo do MVP · conteúdo CC BY-NC-SA 4.0 · desafio de predição, quatro
          bugs para diagnosticar e laboratório livre.
        </p>
      </footer>
    </div>
  );
}
