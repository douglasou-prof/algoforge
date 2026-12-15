import { useCallback, useEffect, useMemo, useState } from "react";

export interface PlayerState {
  indice: number;
  total: number;
  tocando: boolean;
  intervalo: number;
  irPara: (indice: number) => void;
  proximo: () => void;
  anterior: () => void;
  reiniciar: () => void;
  irParaFim: () => void;
  alternar: () => void;
  definirIntervalo: (ms: number) => void;
}

export function usePlayer(total: number, chave: unknown = total): PlayerState {
  const [indice, setIndice] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [intervalo, setIntervalo] = useState(700);
  const ultimo = Math.max(total - 1, 0);

  useEffect(() => {
    setIndice(0);
    setTocando(false);
  }, [chave]);

  const irPara = useCallback(
    (novo: number) => {
      setIndice(Math.min(Math.max(novo, 0), ultimo));
    },
    [ultimo],
  );

  const proximo = useCallback(() => {
    setIndice((atual) => Math.min(atual + 1, ultimo));
  }, [ultimo]);

  const anterior = useCallback(() => {
    setIndice((atual) => Math.max(atual - 1, 0));
  }, []);

  const reiniciar = useCallback(() => {
    setTocando(false);
    setIndice(0);
  }, []);

  const irParaFim = useCallback(() => {
    setTocando(false);
    setIndice(ultimo);
  }, [ultimo]);

  const alternar = useCallback(() => {
    setTocando((ativo) => {
      if (!ativo && indice >= ultimo) setIndice(0);
      return !ativo;
    });
  }, [indice, ultimo]);

  useEffect(() => {
    if (!tocando) return;
    if (indice >= ultimo) {
      setTocando(false);
      return;
    }
    const id = window.setTimeout(() => {
      setIndice((atual) => Math.min(atual + 1, ultimo));
    }, intervalo);
    return () => window.clearTimeout(id);
  }, [tocando, indice, intervalo, ultimo]);

  return useMemo(
    () => ({
      indice,
      total,
      tocando,
      intervalo,
      irPara,
      proximo,
      anterior,
      reiniciar,
      irParaFim,
      alternar,
      definirIntervalo: setIntervalo,
    }),
    [indice, total, tocando, intervalo, irPara, proximo, anterior, reiniciar, irParaFim, alternar],
  );
}
