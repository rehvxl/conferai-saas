"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

export type Preferencias = {
  densidade: "padrao" | "confortavel";
  tema: "automatico" | "claro" | "escuro";
  // Atalhos de uma tecla (WCAG 2.1.4): podem ser desligados. Ctrl/⌘ K é combinação e não é afetado.
  atalhos: boolean;
};

const padrao: Preferencias = { densidade: "padrao", tema: "automatico", atalhos: true };
const CHAVE = "conferai:preferencias";

const Contexto = createContext<{
  preferencias: Preferencias;
  definir: (p: Partial<Preferencias>) => void;
}>({ preferencias: padrao, definir: () => {} });

export const usePreferencias = () => useContext(Contexto);

// Guarda no navegador e aplica na raiz: o tema vai ao `html` (portais e fundo herdam) e a densidade ao
// contêiner do painel. Na integração a escolha fica na Conta (C5) e vem no primeiro render, sem piscar.
export const ProvedorPreferencias = ({ children }: { children: ReactNode }) => {
  const [preferencias, setPreferencias] = useState<Preferencias>(padrao);

  useEffect(() => {
    try {
      const salvas = localStorage.getItem(CHAVE);
      if (salvas) setPreferencias({ ...padrao, ...JSON.parse(salvas) });
    } catch {
      // Sem armazenamento (janela privada): fica no padrão.
    }
  }, []);

  useEffect(() => {
    const raiz = document.documentElement;
    if (preferencias.tema === "automatico") delete raiz.dataset.tema;
    else raiz.dataset.tema = preferencias.tema;
    return () => {
      delete raiz.dataset.tema;
    };
  }, [preferencias.tema]);

  const definir = (p: Partial<Preferencias>) => {
    const novas = { ...preferencias, ...p };
    setPreferencias(novas);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(novas));
    } catch {
      // Sem armazenamento: vale só nesta sessão.
    }
  };

  return <Contexto value={{ preferencias, definir }}>{children}</Contexto>;
};
