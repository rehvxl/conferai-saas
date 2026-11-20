import type postgres from "postgres";
import { enfileirar } from "../fila/fila.ts";

export const TIPO_JOB_NOVA_VERSAO_AFETA_ITENS = "nova_versao_afeta_itens";

export type PayloadNovaVersaoAfetaItens = {
  versaoNovaId: string;
  versaoAnteriorId: string | null;
};

// Interface pública para o módulo `tabelas` chamar após gravar o diff de uma Versão nova.
export const enfileirarAvisosNovaVersao = async (
  sql: postgres.Sql,
  payload: PayloadNovaVersaoAfetaItens,
) => {
  await enfileirar(sql, { tipo: TIPO_JOB_NOVA_VERSAO_AFETA_ITENS, payload });
};
