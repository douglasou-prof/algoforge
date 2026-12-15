import { useState } from "react";
import { Desafio } from "./Desafio";
import { Lab } from "./Lab";

type Aba = "desafio" | "laboratorio";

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
            aria-current={aba === "laboratorio" ? "page" : undefined}
            onClick={() => setAba("laboratorio")}
          >
            Laboratório
          </button>
        </nav>
      </header>

      <main id="conteudo" className="conteudo">
        {aba === "desafio" ? <Desafio /> : <Lab />}
      </main>

      <footer className="rodape">
        <p>
          AlgoForge · protótipo do MVP · conteúdo CC BY-NC-SA 4.0 · o progresso fica apenas neste
          navegador nesta versão.
        </p>
      </footer>
    </div>
  );
}
