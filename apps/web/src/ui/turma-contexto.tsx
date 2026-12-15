import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CHAVE_TURMA,
  carregarTurma,
  entrarNaTurma,
  enviarProgresso,
  limparTurma,
  salvarTurma,
  type TurmaEstudante,
} from "../lib/turma";
import { useProgresso } from "./progresso-contexto";

export type EstadoSync = "inativo" | "pendente" | "sincronizando" | "sincronizado" | "offline" | "erro";

interface ContextoTurma {
  turma: TurmaEstudante | null;
  estado: EstadoSync;
  mensagem: string;
  /** True quando há um progresso guardado esperando a conexão ou uma nova tentativa. */
  temPendente: boolean;
  entrar: (codigo: string, apelido: string) => Promise<void>;
  sair: () => void;
  sincronizarAgora: () => Promise<void>;
}

const Contexto = createContext<ContextoTurma | null>(null);

/** Pausa depois de uma mudança de progresso, para agrupar edições seguidas. */
const ATRASO_SYNC = 1500;
/** Espera entre novas tentativas depois de uma falha (5 s, 10 s, 20 s, 30 s, 30 s...). */
const ESPERAS_RETENTATIVA_MS = [5000, 10000, 20000, 30000];

const MENSAGEM_OFFLINE =
  "Sem internet. O progresso está guardado neste navegador e será enviado quando a conexão voltar.";

function navegadorOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

export function TurmaProvider({ children }: { children: ReactNode }) {
  const { progresso } = useProgresso();
  const [turma, setTurma] = useState<TurmaEstudante | null>(() => carregarTurma());
  const [estado, setEstado] = useState<EstadoSync>(() => (carregarTurma() ? "pendente" : "inativo"));
  const [mensagem, setMensagem] = useState("");
  const [tentativas, setTentativas] = useState(0);
  const token = turma?.token ?? null;

  const turmaRef = useRef(turma);
  const enviando = useRef(false);
  const sincronizarRef = useRef<() => Promise<void>>(async () => {});

  const atualizarTurma = useCallback((nova: TurmaEstudante | null) => {
    turmaRef.current = nova;
    if (nova) salvarTurma(nova);
    else limparTurma();
    setTurma(nova);
  }, []);

  const sincronizarAgora = useCallback(async () => {
    const atual = turmaRef.current;
    const pendente = atual?.pendente;
    if (!atual || !pendente || enviando.current) return;

    if (!navegadorOnline()) {
      setEstado("offline");
      setMensagem(MENSAGEM_OFFLINE);
      return;
    }

    enviando.current = true;
    setEstado("sincronizando");
    try {
      const resultado = await enviarProgresso(atual, pendente.progresso, pendente.versao);
      const mudouDuranteEnvio = atual.versao !== pendente.versao;
      const atualizada: TurmaEstudante = {
        ...atual,
        ultimaSync: resultado.atualizadoEm,
        // Uma mudança que chegou enquanto enviava gera nova versão e continua na fila.
        pendente: mudouDuranteEnvio ? atual.pendente : null,
      };
      atualizarTurma(atualizada);
      setTentativas(0);
      if (atualizada.pendente) {
        setEstado("pendente");
        setMensagem("Há um progresso mais novo esperando para ser enviado.");
      } else {
        setEstado("sincronizado");
        setMensagem(
          resultado.ignorado ? "Progresso já estava em dia na turma." : "Progresso enviado para a turma.",
        );
      }
    } catch (erro) {
      const status = (erro as { status?: number }).status;
      if (status === 0 || !navegadorOnline()) {
        setEstado("offline");
        setMensagem(MENSAGEM_OFFLINE);
      } else {
        setEstado("erro");
        setMensagem(
          status === 401
            ? "Sessão da turma expirada. Saia e entre de novo com o código."
            : `${erro instanceof Error ? erro.message : "Falha ao enviar o progresso."} O progresso está guardado e será enviado de novo.`,
        );
      }
      // Falha de sessão não adianta repetir; as demais tentam de novo com espera crescente.
      if (status !== 401) setTentativas((n) => n + 1);
    } finally {
      enviando.current = false;
    }
  }, [atualizarTurma]);

  useEffect(() => {
    sincronizarRef.current = sincronizarAgora;
  }, [sincronizarAgora]);

  // Coloca o progresso na fila a cada mudança, inclusive ao abrir a página com envio pendente.
  useEffect(() => {
    const atual = turmaRef.current;
    if (!token || !atual) return;
    const versao = atual.versao + 1;
    atualizarTurma({
      ...atual,
      versao,
      pendente: { versao, progresso, criadoEm: new Date().toISOString() },
    });
    setTentativas(0);
    setEstado(navegadorOnline() ? "pendente" : "offline");
    if (!navegadorOnline()) setMensagem(MENSAGEM_OFFLINE);
    const temporizador = setTimeout(() => void sincronizarRef.current(), ATRASO_SYNC);
    return () => clearTimeout(temporizador);
  }, [progresso, token, atualizarTurma]);

  // Nova tentativa com espera crescente enquanto houver algo na fila e o último envio falhou.
  useEffect(() => {
    if ((estado !== "erro" && estado !== "offline") || tentativas === 0 || !turmaRef.current?.pendente) return;
    const espera = ESPERAS_RETENTATIVA_MS[Math.min(tentativas - 1, ESPERAS_RETENTATIVA_MS.length - 1)];
    const temporizador = setTimeout(() => void sincronizarRef.current(), espera);
    return () => clearTimeout(temporizador);
  }, [estado, tentativas]);

  // Quando a internet volta, envia na hora e zera a espera.
  useEffect(() => {
    function aoVoltarOnline() {
      setTentativas(0);
      if (turmaRef.current?.pendente) void sincronizarRef.current();
    }
    window.addEventListener("online", aoVoltarOnline);
    return () => window.removeEventListener("online", aoVoltarOnline);
  }, []);

  const entrar = useCallback(
    async (codigo: string, apelido: string) => {
      const resposta = await entrarNaTurma(codigo, apelido);
      atualizarTurma({
        codigo: resposta.turma,
        apelido: resposta.apelido,
        token: resposta.token,
        ultimaSync: null,
        versao: 0,
        pendente: null,
      });
      setTentativas(0);
      setEstado("pendente");
      setMensagem("Conectado à turma. Enviando o progresso...");
    },
    [atualizarTurma],
  );

  const sair = useCallback(() => {
    atualizarTurma(null);
    setTentativas(0);
    setEstado("inativo");
    setMensagem("Você saiu da turma. O progresso continua salvo neste navegador.");
  }, [atualizarTurma]);

  useEffect(() => {
    function aoMudar(evento: StorageEvent) {
      if (evento.key !== CHAVE_TURMA) return;
      const nova = carregarTurma();
      turmaRef.current = nova;
      setTurma(nova);
      if (!nova) setEstado("inativo");
    }
    window.addEventListener("storage", aoMudar);
    return () => window.removeEventListener("storage", aoMudar);
  }, []);

  const valor = useMemo(
    () => ({
      turma,
      estado,
      mensagem,
      temPendente: Boolean(turma?.pendente),
      entrar,
      sair,
      sincronizarAgora,
    }),
    [turma, estado, mensagem, entrar, sair, sincronizarAgora],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTurma(): ContextoTurma {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useTurma precisa estar dentro de TurmaProvider");
  return contexto;
}
