interface CodeViewProps {
  codigo: string;
  linhaAtual?: number;
  titulo?: string;
}

export function CodeView({ codigo, linhaAtual, titulo = "Programa" }: CodeViewProps) {
  const linhas = codigo.replace(/\n$/, "").split("\n");
  return (
    <figure className="codeview">
      <figcaption>{titulo}</figcaption>
      <pre aria-label={`Código do ${titulo.toLowerCase()}`}>
        {linhas.map((linha, posicao) => {
          const numero = posicao + 1;
          return (
            <div
              key={numero}
              className={`codeview__linha${numero === linhaAtual ? " codeview__linha--atual" : ""}`}
              aria-current={numero === linhaAtual ? "step" : undefined}
            >
              <span className="codeview__numero" aria-hidden="true">
                {numero}
              </span>
              <span className="codeview__texto">{linha === "" ? " " : linha}</span>
            </div>
          );
        })}
      </pre>
    </figure>
  );
}
