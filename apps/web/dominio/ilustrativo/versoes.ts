// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.
import { formatarData } from "../formatar";
import type { VersaoDasTabelas } from "../tipos";

// ---- Versões das tabelas -----------------------------------------------------------------------

const versao = (
  id: string,
  dataIso: string,
  resumo: [number, number, number],
  afetados: [number, number],
  vigente = false,
): VersaoDasTabelas => ({
  id,
  data: formatarData(dataIso),
  dataIso,
  vigente,
  resumo: { acrescentados: resumo[0], removidos: resumo[1], alterados: resumo[2] },
  itensConfirmadosAfetados: afetados[0],
  empresasAfetadas: afetados[1],
});

export const versoes: VersaoDasTabelas[] = [
  versao("T-0043", "2026-11-03", [4, 1, 7], [9, 2], true),
  versao("T-0042", "2026-10-01", [12, 0, 3], [3, 1]),
  versao("T-0041", "2026-09-02", [2, 2, 5], [0, 0]),
  versao("T-0040", "2026-08-04", [30, 0, 0], [0, 0]),
];

export const versaoVigente = versoes[0] as VersaoDasTabelas;
export const versaoAnterior = versoes[1] as VersaoDasTabelas;
export const T42 = { id: versaoAnterior.id, data: versaoAnterior.data };
