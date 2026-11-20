"use server";

import type { AcaoDoPainelSimulado } from "@conferai/contratos";
import { redirect } from "next/navigation";
import { ErroDaApi, simulados } from "../../../dominio/api";

// Painel de desenvolvimento: dispara na Assinatura da Conta logada o que o Stripe faria sozinho.
const disparar = async (acao: AcaoDoPainelSimulado) => {
  let resultado = "feito";
  try {
    await simulados.agirNaAssinatura(acao);
  } catch (erro) {
    if (!(erro instanceof ErroDaApi && erro.status === 409)) throw erro;
    resultado = "sem-assinatura";
  }
  redirect(`/simulado?resultado=${resultado}`);
};

export async function falhaDePagamento() {
  return disparar("falha-de-pagamento");
}

export async function fimDaTolerancia() {
  return disparar("fim-da-tolerancia");
}
