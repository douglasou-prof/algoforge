import { useEffect, useState, type FormEvent } from "react";
import {
  consultarModoTurma,
  normalizarCodigo,
  type TurmaEstudante,
} from "../lib/turma";
import { useTurma, type EstadoSync } from "./turma-contexto";

const ROTULOS: Record<EstadoSync, string> = {
  inativo: "fora da turma",
  pendente: "mudanças para enviar",
  sincronizando: "sincronizando",
  sincronizado: "em dia com a turma",
  offline: "sem internet, progresso guardado",
  erro: "falha no envio",
};

function dataHora(iso: string | null): string {
  if (!iso) return "ainda não enviado";
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "ainda não enviado" : data.toLocaleString("pt-BR");
}

function CartaoConectado({ turma }: { turma: TurmaEstudante }) {
  const { estado, mensagem, temPendente, sair, sincronizarAgora } = useTurma();

  return (
    <section className="card" aria-labelledby="titulo-turma-conectada">
      <div className="card__top">
        <div>
          <p className="sobrelinha">Modo turma · online</p>
          <h1 id="titulo-turma-conectada">Olá, {turma.apelido}</h1>
        </div>
        <span className={`pill ${estado === "sincronizado" ? "pill--ok" : ""}`}>
          {ROTULOS[estado]}
        </span>
      </div>
      <p>
        Você está na turma <strong className="codigo-turma">{turma.codigo}</strong>. A cada mudança
        no desafio, no caça aos bugs ou no laboratório, o progresso é enviado sozinho para o painel
        do professor.
      </p>
      <dl className="turma__dados">
        <div>
          <dt>Apelido na turma</dt>
          <dd>{turma.apelido}</dd>
        </div>
        <div>
          <dt>Última sincronização</dt>
          <dd>{dataHora(turma.ultimaSync)}</dd>
        </div>
        <div>
          <dt>Envios guardados</dt>
          <dd>{temPendente ? "1 aguardando envio" : "nenhum"}</dd>
        </div>
      </dl>
      {mensagem && (
        <p
          className={estado === "erro" || estado === "offline" ? "alerta alerta--erro" : "alerta"}
          role={estado === "erro" || estado === "offline" ? "alert" : "status"}
        >
          {mensagem}
        </p>
      )}
      <div className="acoes">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => void sincronizarAgora()}
          disabled={estado === "sincronizando" || !temPendente}
        >
          Sincronizar agora
        </button>
        <button type="button" className="btn" onClick={sair}>
          Sair da turma
        </button>
      </div>
      <p className="muted">
        O progresso também continua salvo neste navegador. Sem internet, as mudanças ficam
        guardadas e são enviadas sozinhas quando a conexão voltar; ao recarregar a página, o envio
        pendente é retomado. Se você trocar de computador, entre de novo com o mesmo apelido para
        continuar de onde parou. A turma guarda apenas apelido, código e
        progresso — sem nome completo, e-mail ou identificação do dispositivo.
      </p>
    </section>
  );
}

function FormularioEntrada() {
  const { entrar } = useTurma();
  const [codigo, setCodigo] = useState("");
  const [apelido, setApelido] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    const codigoLimpo = normalizarCodigo(codigo);
    if (codigoLimpo.length !== 6) {
      setErro("O código da turma tem 6 caracteres. Confira com o professor.");
      return;
    }
    if (apelido.trim().length < 2) {
      setErro("Escreva um apelido com pelo menos 2 caracteres.");
      return;
    }
    setErro("");
    setEnviando(true);
    try {
      await entrar(codigoLimpo, apelido);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível entrar na turma.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="card" aria-labelledby="titulo-entrar-turma">
      <div className="card__top">
        <div>
          <p className="sobrelinha">Modo turma · online</p>
          <h1 id="titulo-entrar-turma">Entre na turma do professor</h1>
        </div>
        <span className="pill pill--suave">sem senha</span>
      </div>
      <p>
        Digite o código de 6 caracteres que o professor mostrou na aula e escolha um apelido. Não é
        preciso e-mail, senha nem criar conta.
      </p>
      <form className="turma__form" onSubmit={aoEnviar}>
        <label>
          <span>Código da turma</span>
          <input
            value={codigo}
            onChange={(evento) => setCodigo(normalizarCodigo(evento.target.value))}
            placeholder="ex.: K7M2QX"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            required
          />
        </label>
        <label>
          <span>Seu apelido</span>
          <input
            value={apelido}
            onChange={(evento) => setApelido(evento.target.value)}
            placeholder="ex.: ana"
            maxLength={30}
            autoComplete="nickname"
            required
          />
        </label>
        <button type="submit" className="btn btn--primary" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar na turma"}
        </button>
      </form>
      {erro && (
        <p className="alerta alerta--erro" role="alert">
          {erro}
        </p>
      )}
      <p className="muted">
        Ao entrar, este navegador recebe um código de acesso próprio e pseudônimo. O progresso é
        enviado ao painel do professor enquanto você usa o AlgoForge.
      </p>
    </section>
  );
}

export function Turma() {
  const { turma } = useTurma();
  const [modo, setModo] = useState<"verificando" | "online" | "indisponivel" | "offline">("verificando");

  useEffect(() => {
    let ativo = true;
    void consultarModoTurma().then((resultado) => {
      if (ativo) setModo(resultado);
    });
    return () => {
      ativo = false;
    };
  }, []);

  // Quem já entrou na turma vê o próprio cartão mesmo sem conexão: o progresso fica guardado.
  if (turma) return <CartaoConectado turma={turma} />;

  if (modo === "verificando") {
    return (
      <section className="card">
        <p className="sobrelinha">Modo turma</p>
        <h1>Verificando o servidor da turma...</h1>
      </section>
    );
  }

  if (modo === "offline") {
    return (
      <section className="card" aria-labelledby="titulo-turma-sem-conexao">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Modo turma</p>
            <h1 id="titulo-turma-sem-conexao">Sem conexão com o servidor da turma</h1>
          </div>
          <span className="pill">sem internet</span>
        </div>
        <p>
          Confira a internet do computador. O progresso continua salvo neste navegador e pode ser
          exportado como ficha JSON na tela “Meu progresso”. Se você já entrou na turma, o envio
          pendente é retomado sozinho quando a conexão voltar.
        </p>
      </section>
    );
  }

  if (modo === "indisponivel") {
    return (
      <section className="card" aria-labelledby="titulo-turma-indisponivel">
        <div className="card__top">
          <div>
            <p className="sobrelinha">Modo turma · offline</p>
            <h1 id="titulo-turma-indisponivel">O modo turma não está configurado neste ambiente</h1>
          </div>
          <span className="pill pill--suave">sem servidor</span>
        </div>
        <p>
          O progresso continua salvo neste navegador e pode ser exportado como ficha JSON na tela
          “Meu progresso”. O professor importa a ficha no painel local.
        </p>
        <p className="muted">
          Quando o administrador configurar o banco de dados da turma, esta tela passa a pedir apenas
          o código de 6 caracteres e o apelido.
        </p>
      </section>
    );
  }

  return <FormularioEntrada />;
}
