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

export type EstadoSync = "inativo" | "pendente" | "sincronizando" | "sincronizado" | "erro";

interface ContextoTurma {
  turma: TurmaEstudante | null;
  estado: EstadoSync;
  mensagem: string;
  entrar: (codigo: string, apelido: string) => Promise<void>;
  sair: () => void;
  sincronizarAgora: () => Promise<void>;
}

const Contexto = createContext<ContextoTurma | null>(null);

const ATRASO_SYNC = 1500;

export function TurmaProvider({ children }: { children: ReactNode }) {
  const { progresso } = useProgresso();
  const [turma, setTurma] = useState<TurmaEstudante | null>(() => carregarTurma());
  const [estado, setEstado] = useState<EstadoSync>(() => (carregarTurma() ? "pendente" : "inativo"));
  const [mensagem, setMensagem] = useState("");
  const token = turma?.token ?? null;

  const turmaRef = useRef(turma);
  const progressoRef = useRef(progresso);

  useEffect(() => {
    turmaRef.current = turma;
  }, [turma]);

  useEffect(() => {
    progressoRef.current = progresso;
  }, [progresso]);

  const sincronizarAgora = useCallback(async () => {
    const atual = turmaRef.current;
    if (!atual) return;
    setEstado("sincronizando");
    try {
      const resultado = await enviarProgresso(atual, progressoRef.current);
      const atualizada: TurmaEstudante = { ...atual, ultimaSync: resultado.atualizadoEm };
      salvarTurma(atualizada);
      setTurma(atualizada);
      turmaRef.current = atualizada;
      setEstado("sincronizado");
      setMensagem("Progresso enviado para a turma.");
    } catch (erro) {
      setEstado("erro");
      setMensagem(erro instanceof Error ? erro.message : "Falha ao enviar o progresso.");
    }
  }, []);

  const entrar = useCallback(
    async (codigo: string, apelido: string) => {
      const resposta = await entrarNaTurma(codigo, apelido);
      const conectada: TurmaEstudante = {
        codigo: resposta.turma,
        apelido: resposta.apelido,
        token: resposta.token,
        ultimaSync: null,
      };
      salvarTurma(conectada);
      turmaRef.current = conectada;
      setTurma(conectada);
      setEstado("pendente");
      setMensagem("Conectado à turma. Enviando o progresso...");
    },
    [],
  );

  const sair = useCallback(() => {
    limparTurma();
    turmaRef.current = null;
    setTurma(null);
    setEstado("inativo");
    setMensagem("Você saiu da turma. O progresso continua salvo neste navegador.");
  }, []);

  // A cada mudança de progresso, envia depois de uma pausa curta para agrupar edições.
  useEffect(() => {
    if (!token) return;
    setEstado("pendente");
    const temporizador = setTimeout(() => {
      void sincronizarAgora();
    }, ATRASO_SYNC);
    return () => clearTimeout(temporizador);
  }, [progresso, token, sincronizarAgora]);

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
    () => ({ turma, estado, mensagem, entrar, sair, sincronizarAgora }),
    [turma, estado, mensagem, entrar, sair, sincronizarAgora],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTurma(): ContextoTurma {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useTurma precisa estar dentro de TurmaProvider");
  return contexto;
}
