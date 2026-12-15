import { useState } from "react";

export interface BlocoCodigo {
  id: string;
  rotulo: string;
  descricao: string;
  codigo: string;
}

/** Blocos prontos: montam a estrutura (se/senão, laços, leitura e escrita) já indentada no código. */
export const BLOCOS: BlocoCodigo[] = [
  {
    id: "variavel",
    rotulo: "Variável",
    descricao: "Declara uma variável de um tipo",
    codigo: "var\n  nome: inteiro",
  },
  {
    id: "ler",
    rotulo: "Ler",
    descricao: "Lê um valor digitado pelo usuário",
    codigo: "leia(nome)",
  },
  {
    id: "escrever",
    rotulo: "Escrever",
    descricao: "Mostra uma mensagem ou um valor",
    codigo: 'escreva("mensagem")',
  },
  {
    id: "decisao",
    rotulo: "Se / senão",
    descricao: "Escolhe entre dois caminhos",
    codigo: "se nome entao\n  escreva(\"sim\")\n  senao\n  escreva(\"nao\")\nfimse",
  },
  {
    id: "enquanto",
    rotulo: "Enquanto",
    descricao: "Repete enquanto a condição for verdadeira",
    codigo: "enquanto nome faca\n  escreva(\"repete\")\nfimenquanto",
  },
  {
    id: "para",
    rotulo: "Para",
    descricao: "Repete um número conhecido de vezes",
    codigo: "para i de 1 ate 10 faca\n  escreva(i)\nfimpara",
  },
];

const MARCADORES = /\b(nome|mensagem|inteiro)\b/;

interface PaletaBlocosProps {
  onInserir: (codigo: string) => void;
  /** Chamado quando o estudante escolhe o tipo de uma variável nova. */
  tipoPadrao?: string;
}

export function PaletaBlocos({ onInserir, tipoPadrao = "inteiro" }: PaletaBlocosProps) {
  const [tipo, setTipo] = useState(tipoPadrao);
  const [aberta, setAberta] = useState(true);

  function inserir(bloco: BlocoCodigo) {
    const codigo = bloco.id === "variavel" ? bloco.codigo.replace("inteiro", tipo) : bloco.codigo;
    onInserir(codigo);
  }

  return (
    <section className="paleta" aria-label="Blocos de código">
      <div className="paleta__topo">
        <h3>Montar com blocos</h3>
        <p className="muted">Clique num bloco para inseri-lo na linha do cursor. Depois troque o nome destacado.</p>
        <button type="button" className="paleta__alternar" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
          {aberta ? "Ocultar blocos" : "Mostrar blocos"}
        </button>
      </div>
      {aberta ? (
        <div className="paleta__grade">
          {BLOCOS.map((bloco) => (
            <div key={bloco.id} className="paleta__item">
              <button
                type="button"
                className="paleta__botao"
                aria-label={`${bloco.rotulo}: ${bloco.descricao}`}
                title={bloco.descricao}
                // Mantém o cursor e a seleção no editor quando o estudante clica no bloco.
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => inserir(bloco)}
              >
                <span className="paleta__rotulo">{bloco.rotulo}</span>
                <code aria-hidden="true">{bloco.codigo.split("\n")[0]}</code>
              </button>
              {bloco.id === "variavel" ? (
                <label className="paleta__tipo">
                  <span className="muted">Tipo</span>
                  <select value={tipo} onChange={(evento) => setTipo(evento.target.value)} aria-label="Tipo da variável nova">
                    {["inteiro", "real", "texto", "logico"].map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {opcao}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

/** Posição do primeiro marcador ("nome", "mensagem" ou tipo) para o editor selecionar. */
export function posicaoDoMarcador(texto: string): number {
  return texto.search(MARCADORES);
}
