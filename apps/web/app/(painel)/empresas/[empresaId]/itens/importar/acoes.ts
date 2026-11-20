"use server";

import type { PreviaDaPlanilha } from "@conferai/contratos";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../../dominio/api";
import { falha, type ResultadoDaAcao } from "../../../../../../dominio/resultado-da-acao";

// Escritas de I4. O arquivo vai à API como veio (multipart): ela lê CSV e XLSX, confere os limites, isola por
// Conta e recusa Empresa arquivada. Nome e conteúdo do arquivo nunca vão a log.
export async function lerPrevia(
  empresaId: string,
  dados: FormData,
): Promise<ResultadoDaAcao<{ previa: PreviaDaPlanilha }>> {
  try {
    return { ok: true, previa: await api.previaDaPlanilha(empresaId, dados) };
  } catch (erro) {
    return falha(erro);
  }
}

export async function importarPlanilha(
  empresaId: string,
  dados: FormData,
): Promise<ResultadoDaAcao<{ id: string }>> {
  try {
    const importacao = await api.importarPlanilha(empresaId, dados);
    // As contagens de Itens aparecem no cabeçalho da Empresa e na lista de Empresas.
    revalidatePath("/", "layout");
    return { ok: true, id: importacao.id };
  } catch (erro) {
    return falha(erro);
  }
}
