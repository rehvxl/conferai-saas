"use server";

import { revalidatePath } from "next/cache";
import { api } from "../../../dominio/api";
import { avulsaParaItem } from "../../../dominio/fonte-api";
import { falha, type ResultadoDaAcao } from "../../../dominio/resultado-da-acao";
import type { Item } from "../../../dominio/tipos";

// Consulta avulsa (I6): regra e depois IA, sem gravar Item nem histórico, mas consome uma Classificação do
// Plano; por isso as telas são revalidadas (o uso da barra e o aviso de limite mudam). Descrição nunca vai a log.
export async function consultarAvulsa(dados: {
  descricao: string;
  tipo: "mercadoria" | "servico";
  codigo: string;
}): Promise<ResultadoDaAcao<{ item: Item }>> {
  try {
    const r = await api.classificacaoAvulsa({ ...dados, codigo: dados.codigo || null });
    revalidatePath("/", "layout");
    return { ok: true, item: avulsaParaItem(dados, r) };
  } catch (erro) {
    return falha(erro);
  }
}
