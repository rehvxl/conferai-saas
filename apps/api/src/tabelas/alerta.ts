import type postgres from "postgres";

export type TipoAlertaOperacional =
  | "falha_sincronizacao_tabelas"
  | "formato_inesperado_receita"
  | "nova_versao_tabelas";

export const registrarAlertaOperacional = async (
  sql: postgres.Sql,
  tipo: TipoAlertaOperacional,
  detalhes: Record<string, unknown>,
) => {
  await sql`
    insert into tabelas.alerta_operacional (tipo, detalhes)
    values (${tipo}, ${JSON.stringify(detalhes)}::jsonb)
  `;
};
