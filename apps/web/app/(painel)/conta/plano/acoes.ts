"use server";

import { redirect } from "next/navigation";
import { api, ErroDaApi } from "../../../../dominio/api";

// Leva o contador a uma página do Stripe (checkout ou portal). `redirect` lança, então fica fora do `try`.
const irParaOStripe = async (chamada: () => Promise<{ url: string }>) => {
  let url: string;
  try {
    ({ url } = await chamada());
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    // 409: a Assinatura já existe (webhook chegou antes do clique); a tela mostra o estado certo.
    redirect(erro.status === 409 ? "/conta/plano" : "/conta/plano?checkout=erro");
  }
  redirect(url);
};

export async function assinar() {
  return irParaOStripe(api.iniciarCheckout);
}

export async function gerenciarAssinatura() {
  return irParaOStripe(api.abrirPortal);
}
