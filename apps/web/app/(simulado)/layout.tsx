import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { obterProvedores } from "../../dominio/sessao";
import LayoutDeAcesso from "../(acesso)/layout";

// Telas dos provedores simulados (Google, Stripe e o painel de desenvolvimento): só existem com o modo
// `PROVEDORES_SIMULADOS` ligado na API; fora dele a rota é 404. Mesma moldura do acesso.
export default async function LayoutSimulado({ children }: { children: ReactNode }) {
  if (!(await obterProvedores()).simulado) notFound();
  return <LayoutDeAcesso>{children}</LayoutDeAcesso>;
}
