import { notFound } from "next/navigation";
import { listarVersoes, obterVersao } from "../dominio/fonte";
import type { NomeTabela, VersaoDasTabelas } from "../dominio/tipos";

const nomesValidos: NomeTabela[] = [
  "ncm",
  "nbs",
  "cst",
  "cclasstrib",
  "aliquotas",
  "fundamentacao-legal",
];
export const tabelaValida = (t: string): NomeTabela => {
  if (!nomesValidos.includes(t as NomeTabela)) notFound();
  return t as NomeTabela;
};

export const versaoVigenteDe = (versoes: VersaoDasTabelas[]) =>
  versoes.find((v) => v.vigente) ?? (versoes[0] as VersaoDasTabelas);

// A Versão consultada vem de `versao`; sem ela, a vigente. Versão inexistente é ignorada (5.1, regra 3).
export const versaoConsultada = async (id?: string) => {
  const versoes = await listarVersoes();
  return { versoes, versao: (id && (await obterVersao(id))) || versaoVigenteDe(versoes) };
};
