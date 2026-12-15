import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CHAVE_PROGRESSO,
  carregarProgresso,
  progressoInicial,
  salvarProgresso,
  type Progresso,
} from "../lib/progresso";

interface ContextoProgresso {
  progresso: Progresso;
  atualizar: (alterar: (atual: Progresso) => Progresso) => void;
  limpar: () => void;
}

const Contexto = createContext<ContextoProgresso | null>(null);

export function ProgressoProvider({ children }: { children: ReactNode }) {
  const [progresso, setProgresso] = useState<Progresso>(() => carregarProgresso());

  useEffect(() => {
    salvarProgresso(progresso);
  }, [progresso]);

  useEffect(() => {
    function aoMudar(evento: StorageEvent) {
      if (evento.key === CHAVE_PROGRESSO) setProgresso(carregarProgresso());
    }
    window.addEventListener("storage", aoMudar);
    return () => window.removeEventListener("storage", aoMudar);
  }, []);

  const atualizar = useCallback((alterar: (atual: Progresso) => Progresso) => {
    setProgresso((atual) => alterar(atual));
  }, []);

  const limpar = useCallback(() => setProgresso(progressoInicial()), []);

  const valor = useMemo(
    () => ({ progresso, atualizar, limpar }),
    [progresso, atualizar, limpar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useProgresso(): ContextoProgresso {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error("useProgresso precisa estar dentro de ProgressoProvider");
  }
  return contexto;
}
