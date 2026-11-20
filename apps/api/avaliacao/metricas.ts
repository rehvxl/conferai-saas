import type { ResultadoCaso, ResumoMetricas } from "./tipos.ts";

const media = (valores: number[]) =>
  valores.length === 0 ? null : valores.reduce((a, b) => a + b, 0) / valores.length;

export const calcularMetricas = (
  resultados: ResultadoCaso[],
  opcoes?: { provedor?: string; versaoRotulo?: string; data?: string },
): ResumoMetricas & { provedor?: string; versaoRotulo?: string; data?: string } => {
  const validos = resultados.filter((r) => !r.erro);
  const acertosCClassTrib = validos.filter((r) => r.acertouCClassTrib).length;
  const acertosCst = validos.filter((r) => r.acertouCst).length;
  const aRevisar = validos.filter((r) => r.obtido.aRevisar).length;
  const errados = validos.filter((r) => !r.acertouCClassTrib);
  const erradosMarcados = errados.filter((r) => r.obtido.aRevisar).length;

  const confiancasAcertos = validos
    .filter((r) => r.acertouCClassTrib && r.obtido.confiancaNumerica != null)
    .map((r) => r.obtido.confiancaNumerica as number);
  const confiancasErros = validos
    .filter((r) => !r.acertouCClassTrib && r.obtido.confiancaNumerica != null)
    .map((r) => r.obtido.confiancaNumerica as number);

  const porRegra = validos.filter((r) => r.caso.caminhoEsperado === "regra");
  const porIa = validos.filter((r) => r.caso.caminhoEsperado === "ia");

  const n = validos.length || 1;

  return {
    total: resultados.length,
    acertosCClassTrib,
    acertosCst,
    taxaAcertoCClassTrib: acertosCClassTrib / n,
    taxaAcertoCst: acertosCst / n,
    taxaARevisar: aRevisar / n,
    taxaARevisarEntreErrados: errados.length === 0 ? 0 : erradosMarcados / errados.length,
    confiancaMediaAcertos: media(confiancasAcertos),
    confiancaMediaErros: media(confiancasErros),
    custoUsdTotal: validos.reduce((s, r) => s + (r.obtido.custoEstimadoUsd ?? 0), 0),
    tempoMsTotal: resultados.reduce((s, r) => s + r.tempoMs, 0),
    porCaminhoEsperado: {
      regra: {
        total: porRegra.length,
        acertos: porRegra.filter((r) => r.acertouCClassTrib).length,
      },
      ia: {
        total: porIa.length,
        acertos: porIa.filter((r) => r.acertouCClassTrib).length,
      },
    },
    erros: resultados.filter((r) => r.erro).length,
    ...opcoes,
  };
};

export const formatarPct = (valor: number) => `${(valor * 100).toFixed(1)}%`;

export const tabelaResumoTerminal = (resumo: ResumoMetricas): string[] => [
  `Casos avaliados:        ${resumo.total} (${resumo.erros} com falha de execução)`,
  `Acerto cClassTrib:      ${formatarPct(resumo.taxaAcertoCClassTrib)} (${resumo.acertosCClassTrib}/${resumo.total - resumo.erros})`,
  `Acerto CST:             ${formatarPct(resumo.taxaAcertoCst)} (${resumo.acertosCst}/${resumo.total - resumo.erros})`,
  `Taxa "a revisar":       ${formatarPct(resumo.taxaARevisar)}`,
  `"A revisar" nos errados:${formatarPct(resumo.taxaARevisarEntreErrados)}`,
  `Confiança média (certos): ${
    resumo.confiancaMediaAcertos == null ? "—" : resumo.confiancaMediaAcertos.toFixed(3)
  }`,
  `Confiança média (errados): ${
    resumo.confiancaMediaErros == null ? "—" : resumo.confiancaMediaErros.toFixed(3)
  }`,
  `Custo estimado (USD):   ${resumo.custoUsdTotal.toFixed(6)}`,
  `Tempo total:            ${(resumo.tempoMsTotal / 1000).toFixed(1)}s`,
  `Regra (esperado):       ${resumo.porCaminhoEsperado.regra.acertos}/${resumo.porCaminhoEsperado.regra.total}`,
  `IA (esperado):          ${resumo.porCaminhoEsperado.ia.acertos}/${resumo.porCaminhoEsperado.ia.total}`,
];
