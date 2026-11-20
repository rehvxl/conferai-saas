import {
  extrairTabelas,
  extrairTabelasSimples,
  type TabelasExtraidas,
  type TabelasSimplesExtraidas,
} from "@conferai/motor/oraculo/extracao";

// O que a Versão guarda em `tabelas.versao.retrato_motor`: as tabelas do regime regular e, na chave `simples`,
// as do Simples Nacional (mesmo banco oficial). Versão anterior à chave não a tem (`simples` ausente).
export type RetratoMotor = TabelasExtraidas & { simples?: TabelasSimplesExtraidas };

export const extrairRetrato = (caminhoDb: string): RetratoMotor => ({
  ...extrairTabelas(caminhoDb),
  simples: extrairTabelasSimples(caminhoDb),
});
