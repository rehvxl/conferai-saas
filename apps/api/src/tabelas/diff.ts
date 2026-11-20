import type postgres from "postgres";

type ContagensVersao = {
  ncm: number;
  nbs: number;
  situacaoTributaria: number;
  classificacaoTributaria: number;
  vinculoNcm: number;
  vinculoNbs: number;
  aliquotaClassificacao: number;
};

const contar = async (sql: postgres.Sql, versaoId: string): Promise<ContagensVersao> => {
  const [ncm] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.ncm where versao_id = ${versaoId}
  `;
  const [nbs] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.nbs where versao_id = ${versaoId}
  `;
  const [situacao] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.situacao_tributaria where versao_id = ${versaoId}
  `;
  const [classificacao] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.classificacao_tributaria where versao_id = ${versaoId}
  `;
  const [vinculoNcm] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.vinculo_ncm_classificacao where versao_id = ${versaoId}
  `;
  const [vinculoNbs] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.vinculo_nbs_classificacao where versao_id = ${versaoId}
  `;
  const [aliquota] = await sql<{ n: number }[]>`
    select count(*)::int as n from tabelas.aliquota_classificacao where versao_id = ${versaoId}
  `;
  return {
    ncm: ncm?.n ?? 0,
    nbs: nbs?.n ?? 0,
    situacaoTributaria: situacao?.n ?? 0,
    classificacaoTributaria: classificacao?.n ?? 0,
    vinculoNcm: vinculoNcm?.n ?? 0,
    vinculoNbs: vinculoNbs?.n ?? 0,
    aliquotaClassificacao: aliquota?.n ?? 0,
  };
};

const diferencaNcm = async (sql: postgres.Sql, versaoAnteriorId: string, versaoNovaId: string) => {
  const [linha] = await sql<{ adicionados: number; removidos: number }[]>`
    with antigo as (
      select codigo from tabelas.ncm where versao_id = ${versaoAnteriorId}
    ),
    novo as (
      select codigo from tabelas.ncm where versao_id = ${versaoNovaId}
    )
    select
      (select count(*)::int from novo where codigo not in (select codigo from antigo)) as adicionados,
      (select count(*)::int from antigo where codigo not in (select codigo from novo)) as removidos
  `;
  return linha ?? { adicionados: 0, removidos: 0 };
};

const diferencaNbs = async (sql: postgres.Sql, versaoAnteriorId: string, versaoNovaId: string) => {
  const [linha] = await sql<{ adicionados: number; removidos: number }[]>`
    with antigo as (
      select codigo from tabelas.nbs where versao_id = ${versaoAnteriorId}
    ),
    novo as (
      select codigo from tabelas.nbs where versao_id = ${versaoNovaId}
    )
    select
      (select count(*)::int from novo where codigo not in (select codigo from antigo)) as adicionados,
      (select count(*)::int from antigo where codigo not in (select codigo from novo)) as removidos
  `;
  return linha ?? { adicionados: 0, removidos: 0 };
};

const diferencaClassificacao = async (
  sql: postgres.Sql,
  versaoAnteriorId: string,
  versaoNovaId: string,
) => {
  const [linha] = await sql<{ adicionados: number; removidos: number }[]>`
    with antigo as (
      select codigo from tabelas.classificacao_tributaria where versao_id = ${versaoAnteriorId}
    ),
    novo as (
      select codigo from tabelas.classificacao_tributaria where versao_id = ${versaoNovaId}
    )
    select
      (select count(*)::int from novo where codigo not in (select codigo from antigo)) as adicionados,
      (select count(*)::int from antigo where codigo not in (select codigo from novo)) as removidos
  `;
  return linha ?? { adicionados: 0, removidos: 0 };
};

export type ResumoDiffVersao = {
  contagens: { anterior: ContagensVersao; nova: ContagensVersao };
  codigos: Record<string, { adicionados: number; removidos: number }>;
};

export const calcularDiffVersoes = async (
  sql: postgres.Sql,
  versaoAnteriorId: string,
  versaoNovaId: string,
): Promise<ResumoDiffVersao> => {
  const [anterior, nova] = await Promise.all([
    contar(sql, versaoAnteriorId),
    contar(sql, versaoNovaId),
  ]);
  const [ncm, nbs, classificacao] = await Promise.all([
    diferencaNcm(sql, versaoAnteriorId, versaoNovaId),
    diferencaNbs(sql, versaoAnteriorId, versaoNovaId),
    diferencaClassificacao(sql, versaoAnteriorId, versaoNovaId),
  ]);

  return {
    contagens: { anterior, nova },
    codigos: { ncm, nbs, classificacao },
  };
};

export const persistirDiffVersao = async (
  sql: postgres.Sql,
  versaoAnteriorId: string | null,
  versaoNovaId: string,
  resumo: ResumoDiffVersao,
) => {
  await sql`
    insert into tabelas.diff_versao (versao_anterior_id, versao_nova_id, resumo)
    values (${versaoAnteriorId}, ${versaoNovaId}, ${JSON.stringify(resumo)}::jsonb)
    on conflict (versao_nova_id) do nothing
  `;
};
