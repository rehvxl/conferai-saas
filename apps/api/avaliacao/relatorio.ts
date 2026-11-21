import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatarPct, type ResumoMetricas } from "./metricas.ts";
import type { ResultadoCaso } from "./tipos.ts";

export const relatorioMarkdown = (
  resumo: ResumoMetricas & { provedor?: string; versaoRotulo?: string; data?: string },
  resultados: ResultadoCaso[],
): string => {
  const erros = resultados.filter((r) => r.erro);
  const falhas = resultados.filter((r) => !r.erro && !r.acertouCClassTrib).slice(0, 50);

  const linhas = [
    `# Avaliação da Classificação`,
    "",
    `- **Data:** ${resumo.data ?? new Date().toISOString().slice(0, 10)}`,
    `- **Provedor:** ${resumo.provedor ?? "simulado"}`,
    `- **Versão das tabelas:** ${resumo.versaoRotulo ?? "—"}`,
    "",
    "## Resumo",
    "",
    "| Métrica | Valor |",
    "| --- | --- |",
    `| Casos | ${resumo.total} |`,
    `| Falhas de execução | ${resumo.erros} |`,
    `| Acerto cClassTrib | ${formatarPct(resumo.taxaAcertoCClassTrib)} |`,
    `| Acerto CST | ${formatarPct(resumo.taxaAcertoCst)} |`,
    `| Taxa "a revisar" | ${formatarPct(resumo.taxaARevisar)} |`,
    `| "A revisar" entre errados | ${formatarPct(resumo.taxaARevisarEntreErrados)} |`,
    `| Confiança média (acertos) | ${resumo.confiancaMediaAcertos?.toFixed(3) ?? "—"} |`,
    `| Confiança média (erros) | ${resumo.confiancaMediaErros?.toFixed(3) ?? "—"} |`,
    `| Custo estimado (USD) | ${resumo.custoUsdTotal.toFixed(6)} |`,
    `| Tempo total | ${(resumo.tempoMsTotal / 1000).toFixed(1)} s |`,
    `| Regra (esperado) | ${resumo.porCaminhoEsperado.regra.acertos}/${resumo.porCaminhoEsperado.regra.total} |`,
    `| IA (esperado) | ${resumo.porCaminhoEsperado.ia.acertos}/${resumo.porCaminhoEsperado.ia.total} |`,
    "",
  ];

  if (falhas.length > 0) {
    linhas.push(
      "## Amostra de erros de cClassTrib",
      "",
      "| Caso | Esperado | Obtido | Origem |",
      "| --- | --- | --- | --- |",
    );
    for (const r of falhas) {
      linhas.push(
        `| ${r.caso.id} | ${r.caso.esperado.cClassTrib} | ${r.obtido.cClassTrib} | ${r.caso.origem.slice(0, 60)} |`,
      );
    }
    linhas.push("");
  }

  if (erros.length > 0) {
    linhas.push("## Falhas de execução", "");
    for (const r of erros.slice(0, 20)) {
      linhas.push(`- **${r.caso.id}:** ${r.erro}`);
    }
    linhas.push("");
  }

  return linhas.join("\n");
};

export const gravarRelatorio = (
  diretorio: string,
  nomeArquivo: string,
  conteudo: string,
): string => {
  mkdirSync(diretorio, { recursive: true });
  const caminho = join(diretorio, nomeArquivo);
  writeFileSync(caminho, conteudo, "utf8");
  return caminho;
};
