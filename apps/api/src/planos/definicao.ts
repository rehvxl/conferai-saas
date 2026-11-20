import type { PlanoId, RecursoMedido } from "@conferai/contratos";

// Limites por Plano (spec, histórias 12 e 13). `null` é sem limite. Classificação e Simulação são mensais;
// Empresas atendidas é o total em ser (arquivadas contam, Q12), não por mês.
export const LIMITES = {
  gratuito: { empresas: 1, classificacoes: 20, simulacoes: 20 },
  pro: { empresas: null, classificacoes: 1000, simulacoes: null },
} as const satisfies Record<PlanoId, Record<string, number | null>>;

export type ChaveDeUso = keyof (typeof LIMITES)["gratuito"];

export const chaveDoRecurso: Record<RecursoMedido, ChaveDeUso> = {
  classificacao: "classificacoes",
  simulacao: "simulacoes",
};

// Aviso ao se aproximar do limite (19): a partir de 80%.
const PROPORCAO_DO_AVISO = 0.8;

export const situacaoDoLimite = (usadas: number, limite: number | null) => {
  if (limite === null) return "normal" as const;
  if (usadas >= limite) return "atingido" as const;
  return usadas >= Math.ceil(limite * PROPORCAO_DO_AVISO)
    ? ("proximo" as const)
    : ("normal" as const);
};

export const medir = (usadas: number, limite: number | null) => ({
  usadas,
  limite,
  situacao: situacaoDoLimite(usadas, limite),
});
