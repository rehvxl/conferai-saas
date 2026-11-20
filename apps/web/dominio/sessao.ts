import type { Conta, Provedores } from "@conferai/contratos";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

// Lado do servidor da web: pergunta à API quem é a Conta do cookie da requisição. Em produção a API fica
// na rede interna; `API_INTERNA_URL` (ou, na falta, `API_URL`) é o endereço dela vista daqui.
const API = process.env.API_INTERNA_URL ?? process.env.API_URL ?? "http://localhost:3001";

// `cache` do React: layout e páginas da mesma requisição compartilham uma só ida à API.
export const obterContaDaSessao = cache(async (): Promise<Conta | null> => {
  const cookie = (await cookies()).toString();
  if (!cookie) return null;
  const resposta = await fetch(`${API}/contas/eu`, { headers: { cookie }, cache: "no-store" });
  if (resposta.status === 401) return null;
  // API fora do ar não é "sem sessão": falha visível em vez de mandar a pessoa a Entrar em laço.
  if (!resposta.ok) throw new Error(`A API de Contas respondeu ${resposta.status}`);
  return (await resposta.json()) as Conta;
});

// Sem credenciais do Google (ou API indisponível) o botão do Google some; a tela segue funcionando.
export const obterProvedores = async (): Promise<Provedores> => {
  try {
    const resposta = await fetch(`${API}/contas/provedores`, { cache: "no-store" });
    if (resposta.ok) return (await resposta.json()) as Provedores;
  } catch {
    // A tela de acesso não depende do Google para funcionar.
  }
  return { google: false, simulado: false };
};

// Guarda do painel: sem sessão vai a Entrar; Conta sem aceite da versão vigente dos termos (a do Google
// no primeiro login, ou qualquer uma quando os termos mudam) vai à tela A2.
export const exigirContaDoPainel = async (): Promise<Conta> => {
  const conta = await obterContaDaSessao();
  if (!conta) redirect("/entrar");
  if (conta.termosPendentes) redirect("/cadastro/termos");
  return conta;
};
