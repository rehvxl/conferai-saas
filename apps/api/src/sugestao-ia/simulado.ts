import { createHash } from "node:crypto";
import { MODELO_HAIKU } from "./configuracao.ts";
import { estimarCustoUsd } from "./custo.ts";
import type { PortaModeloIA } from "./porta-modelo-ia.ts";

const digest = (texto: string) => createHash("sha256").update(texto).digest();

export const criarModeloSimulado = (): PortaModeloIA => ({
  async sugerir(entrada) {
    const hash = digest(
      [entrada.descricao, entrada.ncm ?? "", entrada.nbs ?? "", entrada.versaoTabelasId].join("\0"),
    );
    const h0 = hash[0] ?? 0;
    const h1 = hash[1] ?? 0;
    const h2 = hash[2] ?? 0;
    const candidato =
      entrada.candidatosCClassTrib[h0 % Math.max(entrada.candidatosCClassTrib.length, 1)] ??
      entrada.candidatosCClassTrib[0];

    const trecho =
      entrada.trechosLegais[h1 % Math.max(entrada.trechosLegais.length, 1)] ??
      entrada.trechosLegais[0];

    const confianca = 0.55 + (h2 % 46) / 100;

    const tokensEntrada = 3_000;
    const tokensSaida = 280;
    const tokensCacheLidos = 1_500;

    return {
      ncm: entrada.ncm,
      nbs: entrada.nbs,
      cst: candidato?.cst ?? "000",
      cClassTrib: candidato?.codigo ?? "000001",
      confianca,
      justificativa: candidato
        ? `Enquadramento simulado: ${candidato.descricao.slice(0, 120)}`
        : "Sugestão simulada sem candidato na Versão",
      fundamentos: trecho
        ? [{ trechoId: trecho.trechoId, trecho: trecho.texto.slice(0, 400) }]
        : [],
      modelo: `simulado:${MODELO_HAIKU}`,
      tokensEntrada,
      tokensSaida,
      tokensCacheLidos,
      custoEstimadoUsd: estimarCustoUsd(tokensEntrada, tokensSaida, tokensCacheLidos),
    };
  },
});
