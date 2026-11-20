"use server";

import { revalidatePath } from "next/cache";
import { api, ErroDaApi } from "../../../../dominio/api";

export type ResultadoDaAcao = { ok: true } | { ok: false; erro: string };

// Escrita de AD1 pela API; quem decide quem pode é ela (`exigirAdministrador`), não esta camada.
const executar = async (chamada: () => Promise<unknown>): Promise<ResultadoDaAcao> => {
  try {
    await chamada();
  } catch (erro) {
    if (erro instanceof ErroDaApi)
      return { ok: false, erro: erro.titulo || "Erro ao falar com a API" };
    throw erro;
  }
  revalidatePath("/admin/contas");
  return { ok: true };
};

export async function concederPlano(contaId: string, motivo: string, fimEm?: string) {
  return executar(() => api.conceder(contaId, { plano: "pro", motivo, ...(fimEm && { fimEm }) }));
}

export async function revogarPlano(contaId: string, motivo: string) {
  return executar(() => api.revogar(contaId, motivo));
}
