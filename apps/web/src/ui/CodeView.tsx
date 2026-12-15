import { destacar } from "../lib/highlight";
import { TrechosDestacados } from "./EditorCodigo";

interface CodeViewProps {
  codigo: string;
  linhaAtual?: number;
  linhaSelecionada?: number;
  onSelecionarLinha?: (linha: number) => void;
  titulo?: string;
}

export function CodeView({
  codigo,
  linhaAtual,
  linhaSelecionada,
  onSelecionarLinha,
  titulo = "Programa",
}: CodeViewProps) {
  const linhas = codigo.replace(/\n$/, "").split("\n");
  return (
    <figure className="codeview">
      <figcaption>{titulo}</figcaption>
      <pre aria-label={`Código do ${titulo.toLowerCase()}`}>
        {linhas.map((linha, posicao) => {
          const numero = posicao + 1;
          const classes = [
            "codeview__linha",
            numero === linhaAtual ? "codeview__linha--atual" : "",
            numero === linhaSelecionada ? "codeview__linha--selecionada" : "",
            onSelecionarLinha ? "codeview__linha--botao" : "",
          ]
            .filter(Boolean)
            .join(" ");
          const conteudo = (
            <>
              <span className="codeview__numero" aria-hidden="true">
                {numero}
              </span>
              <span className="codeview__texto">{linha === "" ? " " : <TrechosDestacados trechos={destacar(linha)} />}</span>
            </>
          );
          if (onSelecionarLinha) {
            return (
              <button
                key={numero}
                type="button"
                className={classes}
                aria-label={`Linha ${numero}: ${linha.trim()}`}
                aria-pressed={numero === linhaSelecionada}
                onClick={() => onSelecionarLinha(numero)}
              >
                {conteudo}
              </button>
            );
          }
          return (
            <div
              key={numero}
              className={classes}
              aria-current={numero === linhaAtual ? "step" : undefined}
            >
              {conteudo}
            </div>
          );
        })}
      </pre>
    </figure>
  );
}
