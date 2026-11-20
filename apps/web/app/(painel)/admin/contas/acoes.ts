"use server";

import { revalidatePath } from "next/cache";
import { ajustarOrcamentoDeIa } from "../../../../dominio/admin-uso";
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

// Vazio volta ao padrão do Plano; valor inválido é recusado aqui, antes da API.
export async function ajustarLimiteDeGasto(contaId: string, limite: string) {
  const texto = limite.trim().replace(",", ".");
  const valor = texto === "" ? null : Number(texto);
  if (valor !== null && (!Number.isFinite(valor) || valor < 0))
    return { ok: false, erro: "Informe um valor em US$, como 5.00" } satisfies ResultadoDaAcao;
  const r = await executar(() => ajustarOrcamentoDeIa(contaId, valor));
  if (r.ok) revalidatePath("/admin/uso");
  return r;
}
