import type { ResultadoBuscaTrecho } from "@conferai/corpus";
import type postgres from "postgres";
import { buscarTrechosLegais } from "../corpus/busca.ts";
import type { CandidatoClassTrib, TrechoNoPrompt } from "./porta-modelo-ia.ts";

const trechoParaPrompt = (t: ResultadoBuscaTrecho): TrechoNoPrompt => ({
  trechoId: t.trechoId,
  documento: t.norma,
  referencia: t.referenciaRotulo,
  texto: t.texto,
});

export const buscarContextoLegal = async (
  sql: postgres.Sql,
  descricao: string,
  ncm?: string,
  candidatosCClassTrib: string[] = [],
): Promise<{ trechos: ResultadoBuscaTrecho[]; trechosNoPrompt: TrechoNoPrompt[] }> => {
  const consultas = [descricao];
  if (ncm) consultas.push(`NCM:${ncm}`);
  for (const c of candidatosCClassTrib.slice(0, 5)) consultas.push(`cClassTrib:${c}`);

  const vistos = new Set<string>();
  const trechos: ResultadoBuscaTrecho[] = [];
  for (const consulta of consultas) {
    const hits = await buscarTrechosLegais(sql, { consulta, limite: 10 });
    for (const h of hits) {
      if (vistos.has(h.trechoId)) continue;
      vistos.add(h.trechoId);
      trechos.push(h);
    }
  }
  return { trechos, trechosNoPrompt: trechos.map(trechoParaPrompt) };
};

export const listarCandidatosCClassTrib = async (
  sql: postgres.Sql,
  versaoTabelasId: string,
  ncm?: string,
  nbs?: string,
): Promise<CandidatoClassTrib[]> => {
  if (ncm) {
    const linhas = await sql<{ codigo: string; descricao: string; situacao: string }[]>`
      select c.codigo, c.descricao, c.situacao_codigo as situacao
      from tabelas.vinculo_ncm_classificacao v
      join tabelas.classificacao_tributaria c
        on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
      where v.versao_id = ${versaoTabelasId}::uuid and v.ncm = ${ncm}
      order by c.codigo
    `;
    return linhas.map((l) => ({
      codigo: l.codigo,
      descricao: l.descricao,
      cst: l.situacao,
    }));
  }
  if (nbs) {
    const linhas = await sql<{ codigo: string; descricao: string; situacao: string }[]>`
      select c.codigo, c.descricao, c.situacao_codigo as situacao
      from tabelas.vinculo_nbs_classificacao v
      join tabelas.classificacao_tributaria c
        on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
      where v.versao_id = ${versaoTabelasId}::uuid and v.nbs = ${nbs}
      order by c.codigo
    `;
    return linhas.map((l) => ({
      codigo: l.codigo,
      descricao: l.descricao,
      cst: l.situacao,
    }));
  }
  return [];
};

export const baseLegalDaSaida = (
  fundamentos: { trechoId: string; trecho: string }[],
  trechos: ResultadoBuscaTrecho[],
) =>
  fundamentos.map((f) => {
    const origem = trechos.find((t) => t.trechoId === f.trechoId);
    return {
      documento: origem?.norma ?? "corpus",
      referencia: origem?.referenciaRotulo ?? f.trechoId,
      trecho: f.trecho,
      url: undefined as string | undefined,
    };
  });
