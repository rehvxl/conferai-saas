import type { PlanoId } from "@conferai/contratos";

// Orçamento mensal padrão de IA (USD) por Plano; o custo de cada chamada é somado no mês de Brasília.
export const ORCAMENTO_IA_USD_MENSAL: Record<PlanoId, number> = {
  gratuito: 0.5,
  pro: 50,
};

// Confiança abaixo disto marca a sugestão para revisão humana (sobrescrevível por variável de ambiente).
export const LIMIAR_CONFIANCA_PADRAO = 0.7;

// Preços Claude Haiku 5.5 (USD por milhão de tokens), para custo estimado.
export const PRECO_HAIKU = {
  entradaPorMTok: 0.1,
  saidaPorMTok: 0.5,
  leituraCachePorMTok: 0.01,
} as const;

export const MODELO_HAIKU = "claude-haiku-5-5";
