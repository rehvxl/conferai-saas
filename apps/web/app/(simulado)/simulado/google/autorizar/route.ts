import { type NextRequest, NextResponse } from "next/server";
import { ErroDaApi, simulados } from "../../../../../dominio/api";

// "Escolher a conta" no consentimento simulado. A API devolve o callback do login com o código do perfil, e o
// navegador segue por ele (redirecionamento de verdade, não navegação do Next) como se viesse do Google.
export async function POST(request: NextRequest) {
  const dados = await request.formData();
  const campo = (nome: string) => String(dados.get(nome) ?? "").trim();
  const state = campo("state");
  try {
    const { url } = await simulados.autorizarGoogle({
      email: campo("email"),
      emailVerificado: campo("verificado") === "sim",
      nome: campo("nome") || undefined,
      state,
    });
    return NextResponse.redirect(url, 303);
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    const volta = new URL("/simulado/google", request.nextUrl);
    volta.search = new URLSearchParams({ state, erro: "email" }).toString();
    return NextResponse.redirect(volta, 303);
  }
}
