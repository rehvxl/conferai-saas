import type { EstadoDaSincronizacao } from "@conferai/contratos";
import type postgres from "postgres";

// A sincronização é diária (ADR 0003): ficar mais de dois ciclos sem sucesso é "mais tempo do que o
// esperado" (padrão 7.7 da arquitetura de informação). Um ciclo perdido, por si só, não assusta o contador.
export const HORAS_ATE_DESATUALIZADA = 48;

// Sem nenhuma sincronização registrada, a referência é a carga da Versão mais recente: as tabelas
// estão tão atuais quanto a última vez que alguém as trouxe da Receita.
export const estadoDaSincronizacao = async (sql: postgres.Sql): Promise<EstadoDaSincronizacao> => {
  const [linha] = await sql<
    { sincronizada_em: string | null; falha_em: string | null; desatualizada: boolean | null }[]
  >`
    with ref as (
      select coalesce(e.ultima_sucesso_em, v.carga_em) as sincronizada_em,
             case when e.ultimo_erro is not null then e.ultima_tentativa_em end as falha_em
      from (select max(criada_em) as carga_em from tabelas.versao) v
      left join tabelas.sincronizacao_estado e on e.id = 1
    )
    select
      to_char(sincronizada_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as sincronizada_em,
      to_char(falha_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as falha_em,
      sincronizada_em < now() - make_interval(hours => ${HORAS_ATE_DESATUALIZADA}::int) as desatualizada
    from ref
  `;
  return {
    ultimaSincronizacaoEm: linha?.sincronizada_em ?? null,
    ultimaFalhaEm: linha?.falha_em ?? null,
    desatualizada: linha?.desatualizada ?? false,
  };
};
