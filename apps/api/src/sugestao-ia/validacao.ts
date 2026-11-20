import type { ResultadoBuscaTrecho } from "@conferai/corpus";
import type postgres from "postgres";
import type { FundamentoCitado, SaidaModeloIA } from "./porta-modelo-ia.ts";

export type ContextoValidacao = {
  sql: postgres.Sql;
  versaoTabelasId: string;
  ncm?: string;
  nbs?: string;
  trechosRecuperados: ResultadoBuscaTrecho[];
  candidatosCClassTrib: Set<string>;
  limiarConfianca: number;
};

const cClassTribValidoParaCodigo = async (
  sql: postgres.Sql,
  versaoId: string,
  ncm: string | undefined,
  nbs: string | undefined,
  cClassTrib: string,
): Promise<boolean> => {
  if (ncm) {
    const [linha] = await sql<{ ok: boolean }[]>`
      select exists (
        select 1 from tabelas.vinculo_ncm_classificacao v
        where v.versao_id = ${versaoId}::uuid and v.ncm = ${ncm} and v.classificacao_codigo = ${cClassTrib}
      ) as ok
    `;
    return linha?.ok ?? false;
  }
  if (nbs) {
    const [linha] = await sql<{ ok: boolean }[]>`
      select exists (
        select 1 from tabelas.vinculo_nbs_classificacao v
        where v.versao_id = ${versaoId}::uuid and v.nbs = ${nbs} and v.classificacao_codigo = ${cClassTrib}
      ) as ok
    `;
    return linha?.ok ?? false;
  }
  return false;
};

const fundamentoNoContexto = (
  fundamento: FundamentoCitado,
  trechos: ResultadoBuscaTrecho[],
): boolean => trechos.some((t) => t.trechoId === fundamento.trechoId);

export type ResultadoValidacao = {
  aRevisar: boolean;
  motivos: string[];
};

export const validarSaida = async (
  saida: SaidaModeloIA,
  ctx: ContextoValidacao,
): Promise<ResultadoValidacao> => {
  const motivos: string[] = [];
  const codigo = saida.cClassTrib;
  const noConjunto = ctx.candidatosCClassTrib.has(codigo);
  const naVersao =
    noConjunto &&
    (await cClassTribValidoParaCodigo(
      ctx.sql,
      ctx.versaoTabelasId,
      ctx.ncm ?? saida.ncm,
      ctx.nbs ?? saida.nbs,
      codigo,
    ));
  if (!naVersao)
    motivos.push("cClassTrib inexistente ou incompatível com o NCM/NBS na Versão das tabelas");

  const fundamentosOk =
    saida.fundamentos.length > 0 &&
    saida.fundamentos.every((f) => fundamentoNoContexto(f, ctx.trechosRecuperados));
  if (!fundamentosOk)
    motivos.push("base legal citada não consta entre os trechos recuperados do corpus");

  if (saida.confianca < ctx.limiarConfianca)
    motivos.push(`confiança abaixo do limiar (${ctx.limiarConfianca})`);

  return { aRevisar: motivos.length > 0, motivos };
};
