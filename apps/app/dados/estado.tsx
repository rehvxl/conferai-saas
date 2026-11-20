import { useColorScheme } from "nativewind";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { avisosIniciais, HOJE, itensIniciais, VERSAO_VIGENTE } from "./ilustrativo";
import type { Aviso, Item } from "./tipos";

// Estado do protótipo: guarda no aparelho o que o contador faz (confirmar, reabrir, ler aviso). Na
// integração cada ação vira uma chamada ao cliente tipado e este arquivo troca por consultas, com a
// mesma interface para as telas.
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

type Estado = {
  itens: Item[];
  avisos: Aviso[];
  offline: boolean;
  notificacoes: boolean;
  aparencia: "sistema" | "claro" | "escuro";
  definirAparencia: (v: "sistema" | "claro" | "escuro") => void;
  definirOffline: (v: boolean) => void;
  definirNotificacoes: (v: boolean) => void;
  confirmar: (id: string) => void;
  reabrir: (id: string) => void;
  manterConfirmada: (id: string) => void;
  corrigir: (id: string, cClassTrib: string) => void;
  lerAviso: (id: string) => void;
};

const Contexto = createContext<Estado | null>(null);

export const ProvedorDeDados = ({ children }: { children: ReactNode }) => {
  // Só do protótipo: `?simular=offline` abre o app já sem internet (M6, história 100).
  const simular = new URLSearchParams(globalThis.location?.search).get("simular");
  const [itens, setItens] = useState(itensIniciais);
  const [avisos, setAvisos] = useState(avisosIniciais);
  const [offline, setOffline] = useState(simular === "offline");
  const [notificacoes, setNotificacoes] = useState(simular !== "sem-notificacoes");
  const [aparencia, setAparencia] = useState<"sistema" | "claro" | "escuro">("sistema");
  const { setColorScheme } = useColorScheme();

  const mudar = useCallback((id: string, f: (i: Item) => Item) => {
    setItens((xs) => xs.map((x) => (x.id === id ? f(x) : x)));
  }, []);

  const valor = useMemo<Estado>(
    () => ({
      itens,
      avisos,
      offline,
      notificacoes,
      aparencia,
      definirAparencia: (v) => {
        setAparencia(v);
        setColorScheme(v === "sistema" ? "system" : v === "claro" ? "light" : "dark");
      },
      definirOffline: setOffline,
      definirNotificacoes: setNotificacoes,
      // Confirmar é ato do profissional, com registro de quem e quando (princípio 2).
      confirmar: (id) =>
        mudar(id, (i) => ({
          ...i,
          estado: "confirmada",
          aRevisar: undefined,
          confirmadaPor: "Você",
          confirmadaEm: dataBr(HOJE),
        })),
      reabrir: (id) =>
        mudar(id, (i) => ({
          ...i,
          estado: "sugerida",
          confirmadaPor: undefined,
          confirmadaEm: undefined,
          afetadoPor: undefined,
          revisadaNa: undefined,
        })),
      // "Manter confirmada, revisada na Versão X": continua confirmada, sem novo estado (Q5).
      manterConfirmada: (id) =>
        mudar(id, (i) => ({ ...i, afetadoPor: undefined, revisadaNa: VERSAO_VIGENTE.id })),
      corrigir: (id, cClassTrib) =>
        mudar(id, (i) => ({
          ...i,
          estado: "sugerida",
          origem: "regra",
          aRevisar: undefined,
          justificativa: undefined,
          confianca: undefined,
          codigos: i.codigos && { ...i.codigos, cClassTrib },
        })),
      lerAviso: (id) => setAvisos((xs) => xs.map((x) => (x.id === id ? { ...x, lido: true } : x))),
    }),
    [itens, avisos, offline, notificacoes, aparencia, mudar, setColorScheme],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
};

export const useDados = () => {
  const c = useContext(Contexto);
  if (!c) throw new Error("useDados fora do ProvedorDeDados");
  return c;
};
