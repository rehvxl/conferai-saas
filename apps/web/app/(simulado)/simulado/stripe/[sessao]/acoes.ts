"use server";

import type { AcaoDaSessaoSimulada } from "@conferai/contratos";
import { redirect } from "next/navigation";
import { ErroDaApi, simulados } from "../../../../../dominio/api";

// Aprova o checkout ou age no portal simulado e volta ao Conferai. `redirect` lança, então fica fora do `try`.
export async function agir(sessao: string, acao: AcaoDaSessaoSimulada) {
  let url: string;
  try {
    ({ url } = await simulados.agirNaSessao(sessao, acao));
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    redirect(`/simulado/stripe/${encodeURIComponent(sessao)}`);
  }
  redirect(url);
}
