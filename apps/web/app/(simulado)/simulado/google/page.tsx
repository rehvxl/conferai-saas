import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsentimentoGoogle } from "../../../../componentes/telas/simulado";
import { um } from "../../../../prototipo/params";

export const metadata: Metadata = { title: "Google simulado" };

export default async function GoogleSimulado({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const state = um(params.state);
  // Sem o `state` do login em andamento não há para onde voltar.
  if (!state) notFound();
  return (
    <ConsentimentoGoogle
      state={state}
      email={um(params.email)}
      invalido={um(params.erro) === "email"}
    />
  );
}
