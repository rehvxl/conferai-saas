import { PRECO_HAIKU } from "./configuracao.ts";

export const estimarCustoUsd = (
  tokensEntrada: number,
  tokensSaida: number,
  tokensCacheLidos = 0,
): number => {
  const entradaNova = Math.max(0, tokensEntrada - tokensCacheLidos);
  const custo =
    (entradaNova * PRECO_HAIKU.entradaPorMTok +
      tokensCacheLidos * PRECO_HAIKU.leituraCachePorMTok +
      tokensSaida * PRECO_HAIKU.saidaPorMTok) /
    1_000_000;
  return Math.round(custo * 1_000_000) / 1_000_000;
};
