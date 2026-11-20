import { describe, expect, it } from "vitest";
import { calcularMetricas, formatarPct, tabelaResumoTerminal } from "../avaliacao/metricas.ts";
import type { CasoGabarito, ResultadoCaso } from "../avaliacao/tipos.ts";

const caso = (id: string, caminho: "regra" | "ia"): CasoGabarito => ({
  id,
  entrada: { descricao: "teste", tipo: "mercadoria", codigo: "12345678", unidade: "UN" },
  esperado: { cClassTrib: "200001", cst: "200" },
  origem: "teste",
  caminhoEsperado: caminho,
});

const resultado = (
  c: CasoGabarito,
  acerto: boolean,
  extra?: Partial<ResultadoCaso["obtido"]>,
): ResultadoCaso => ({
  caso: c,
  obtido: {
    origem: "ia",
    cClassTrib: acerto ? c.esperado.cClassTrib : "999999",
    cst: acerto ? c.esperado.cst : "999",
    ncmNbs: "12345678",
    aRevisar: !acerto,
    confiancaNumerica: acerto ? 0.9 : 0.55,
    custoEstimadoUsd: 0.00032,
    ...extra,
  },
  acertouCClassTrib: acerto,
  acertouCst: acerto,
  tempoMs: 10,
});

describe("métricas da avaliação da Classificação", () => {
  it("agrega acertos, taxas e confiança", () => {
    const casos = [caso("a", "regra"), caso("b", "ia"), caso("c", "ia")];
    const r = calcularMetricas([
      resultado(casos[0] as CasoGabarito, true, { origem: "regra", aRevisar: false }),
      resultado(casos[1] as CasoGabarito, true),
      resultado(casos[2] as CasoGabarito, false),
    ]);
    expect(r.acertosCClassTrib).toBe(2);
    expect(r.taxaAcertoCClassTrib).toBeCloseTo(2 / 3);
    expect(r.taxaARevisarEntreErrados).toBe(1);
    expect(r.confiancaMediaAcertos).toBeCloseTo(0.9);
    expect(r.confiancaMediaErros).toBeCloseTo(0.55);
    expect(r.porCaminhoEsperado.regra.total).toBe(1);
    expect(r.porCaminhoEsperado.ia.total).toBe(2);
  });

  it("formata resumo para o terminal", () => {
    const linhas = tabelaResumoTerminal(
      calcularMetricas([resultado(caso("x", "ia"), true)], { provedor: "simulado" }),
    );
    expect(linhas.some((l) => l.includes(formatarPct(1)))).toBe(true);
  });
});
