import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
} from "react";
import { posicaoDoMarcador } from "./PaletaBlocos";
import { destacarLinhas, type Trecho } from "../lib/highlight";

interface EditorCodigoProps {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  linhas?: number;
  /** Mensagem extra para leitores de tela, ligada ao campo. */
  descricao?: string;
  /** Linhas de apoio mostradas logo acima do campo (ex.: paleta de blocos). */
  apoio?: ReactNode;
}

export interface EditorCodigoRef {
  /** Coloca texto no lugar da seleção, mantendo a indentação da linha e selecionando o primeiro "nome". */
  inserir: (texto: string) => void;
  focar: () => void;
}

export function TrechosDestacados({ trechos }: { trechos: Trecho[] }) {
  return (
    <>
      {trechos.map((trecho, posicao) =>
        trecho.classe ? (
          <span key={posicao} className={`tok tok--${trecho.classe}`}>
            {trecho.texto}
          </span>
        ) : (
          <span key={posicao}>{trecho.texto}</span>
        ),
      )}
    </>
  );
}

/**
 * Campo de código com destaque de sintaxe. O destaque é uma camada somente leitura atrás de um
 * textarea transparente: a digitação, o cursor, a seleção e a acessibilidade continuam sendo do
 * textarea nativo, e a camada só repete o texto com cores.
 */
export const EditorCodigo = forwardRef<EditorCodigoRef, EditorCodigoProps>(function EditorCodigo(
  { id, rotulo, valor, onChange, linhas = 16, descricao, apoio },
  ref,
) {
  const camada = useRef<HTMLPreElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const cursorPendente = useRef<[number, number] | null>(null);

  // Depois de cada mudança de valor, repõe o cursor onde o editor decidiu (Tab, Enter ou bloco inserido).
  useLayoutEffect(() => {
    const campo = campoRef.current;
    const posicao = cursorPendente.current;
    if (campo && posicao) {
      campo.setSelectionRange(posicao[0], posicao[1]);
      cursorPendente.current = null;
    }
  }, [valor]);

  useImperativeHandle(ref, () => ({
    focar() {
      campoRef.current?.focus();
    },
    inserir(texto: string) {
      const campo = campoRef.current;
      if (!campo) return;
      const inicio = campo.selectionStart;
      const fim = campo.selectionEnd;
      const antes = valor.slice(0, inicio);
      const depois = valor.slice(fim);

      // Indentação da linha onde está o cursor.
      const inicioLinha = antes.lastIndexOf("\n") + 1;
      const restoDaLinha = antes.slice(inicioLinha);
      const recuo = /^[ \t]*/.exec(restoDaLinha)?.[0] ?? "";
      // Linha em branco no cursor: o bloco ocupa a linha inteira, já com o recuo dela.
      // Caso contrário, começa numa linha nova com o mesmo recuo.
      const linhaVazia = restoDaLinha.trim() === "";
      const partes = texto
        .split("\n")
        .map((parte, posicao) => (parte && (posicao > 0 || (linhaVazia && restoDaLinha === "")) ? recuo + parte : parte));
      const bloco = (linhaVazia ? "" : `\n${recuo}`) + partes.join("\n");
      const sufixo = depois.startsWith("\n") ? "" : "\n";
      const novo = antes + bloco + sufixo + depois;
      const posicaoNome = posicaoDoMarcador(bloco);
      const tamanhoNome = /\b(nome|mensagem|inteiro)\b/.exec(bloco.slice(posicaoNome))?.[0].length ?? 0;
      const ajuste = posicaoNome >= 0 ? posicaoNome : bloco.length;
      const pos = inicio + ajuste;
      cursorPendente.current = [pos, posicaoNome >= 0 ? pos + tamanhoNome : pos];
      onChange(novo);
      campo.focus();
      requestAnimationFrame(() => {
        const linhaAtual = novo.slice(0, inicio + bloco.length).split("\n").length;
        const alturaLinha = parseFloat(getComputedStyle(campo).lineHeight) || 24;
        if (linhaAtual * alturaLinha > campo.scrollTop + campo.clientHeight - alturaLinha * 2) {
          campo.scrollTop = linhaAtual * alturaLinha - campo.clientHeight / 2;
        }
        campo.dispatchEvent(new Event("scroll", { bubbles: true }));
      });
    },
  }));
  const linhasDestacadas = useMemo(() => destacarLinhas(valor), [valor]);
  const totalLinhas = valor.replace(/\n$/, "").split("\n").length;

  function acompanharRolagem(evento: UIEvent<HTMLTextAreaElement>) {
    const alvo = evento.currentTarget;
    if (!camada.current) return;
    camada.current.scrollTop = alvo.scrollTop;
    camada.current.scrollLeft = alvo.scrollLeft;
  }

  function tratarTecla(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
    const campo = evento.currentTarget;

    // Enter copia a indentação da linha atual para a nova linha.
    if (evento.key === "Enter" && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      const inicio = campo.selectionStart;
      const fim = campo.selectionEnd;
      const antes = valor.slice(0, inicio);
      const inicioLinha = antes.lastIndexOf("\n") + 1;
      const recuo = /^[ \t]*/.exec(antes.slice(inicioLinha))?.[0] ?? "";
      evento.preventDefault();
      onChange(`${antes}\n${recuo}${valor.slice(fim)}`);
      cursorPendente.current = [inicio + 1 + recuo.length, inicio + 1 + recuo.length];
      return;
    }

    // Tab indenta com dois espaços; Shift+Tab sai do campo, como nos campos comuns.
    if (evento.key !== "Tab" || evento.shiftKey) return;
    evento.preventDefault();
    const inicio = campo.selectionStart;
    const fim = campo.selectionEnd;
    // Coloca o cursor depois dos dois espaços inseridos.
    cursorPendente.current = [inicio + 2, inicio + 2];
    onChange(`${valor.slice(0, inicio)}  ${valor.slice(fim)}`);
  }

  return (
    <div className="editor">
      <label htmlFor={id}>{rotulo}</label>
      {apoio}
      <div className="editor__caixa">
        <pre className="editor__camada" aria-hidden="true" ref={camada}>
          {linhasDestacadas.map((trechos, posicao) => (
            <span className="editor__linha" key={posicao}>
              <TrechosDestacados trechos={trechos} />
              {"\n"}
            </span>
          ))}
        </pre>
        <textarea
          id={id}
          ref={campoRef}
          className="editor__texto"
          value={valor}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="soft"
          rows={linhas}
          onChange={(evento: ChangeEvent<HTMLTextAreaElement>) => onChange(evento.target.value)}
          onScroll={acompanharRolagem}
          onKeyDown={tratarTecla}
          aria-describedby={`${id}-contador${descricao ? ` ${id}-ajuda` : ""}`}
        />
      </div>
      <p className="contador" id={`${id}-contador`}>
        {totalLinhas} {totalLinhas === 1 ? "linha" : "linhas"}
        {descricao ? (
          <span id={`${id}-ajuda`} className="editor__ajuda">
            {" "}
            · {descricao}
          </span>
        ) : null}
      </p>
    </div>
  );
});
