import type { Metadata } from "next";
import { ConfirmarEmail } from "../../../componentes/telas/acesso";
import { um } from "../../../prototipo/params";

export const metadata: Metadata = { title: "Confirmar e-mail" };

// Sem `token` é a espera pelo e-mail; com `token` (link do e-mail) a tela confirma ao abrir.
export default async function Confirmar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  return <ConfirmarEmail token={um((await searchParams).token)} />;
}
