import { type Params, um } from "./params";

// Só dos protótipos: `?simular=` força o estado de uma região para revisar cada um sem backend. Na
// integração o estado vem de `loading.tsx`, `error.tsx`, do resultado vazio e do Plano da Conta, e esta
// pasta sai.
export type EstadoSimulado =
  | "completo"
  | "carregando"
  | "vazio"
  | "erro"
  | "limite"
  | "desatualizadas";

export const rotulosSimulados: Record<EstadoSimulado, string> = {
  completo: "Completo",
  carregando: "Carregando",
  vazio: "Vazio",
  erro: "Erro",
  limite: "Limite do Plano",
  desatualizadas: "Tabelas desatualizadas",
};

export const simulado = (p: Params, validos: readonly string[] = []): string => {
  const v = um(p.simular);
  return v && (validos.length === 0 || validos.includes(v)) ? v : "completo";
};
