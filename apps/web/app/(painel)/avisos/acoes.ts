"use server";

import { revalidatePath } from "next/cache";
import { apiIntegrada } from "../../../dominio/api";
import { marcarTodosLidos } from "../../../dominio/avisos";
import { falha, type ResultadoDaAcao } from "../../../dominio/resultado-da-acao";

// N1: marca todos os avisos da Conta como lidos. Sem `API_URL` só a tela muda (protótipo). Com ela, a API marca e
// o contador da barra é recalculado no layout.
export async function marcarTodosComoLidos(): Promise<ResultadoDaAcao> {
  if (!apiIntegrada()) return { ok: true };
  try {
    await marcarTodosLidos();
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
