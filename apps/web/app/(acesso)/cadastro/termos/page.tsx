import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AceiteDosTermos } from "../../../../componentes/telas/acesso";
import { rotaInterna } from "../../../../dominio/rota-interna";
import { obterContaDaSessao } from "../../../../dominio/sessao";
import { um } from "../../../../prototipo/params";

export const metadata: Metadata = { title: "Aceite dos termos" };

// Destino do login com Google quando a Conta é nova. Sem sessão volta a Entrar. Quem já aceitou pode
// repetir o aceite sem efeito (a API mantém a data do primeiro).
export default async function Termos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const proximo = rotaInterna(um((await searchParams).proximo));
  const conta = await obterContaDaSessao();
  if (!conta) redirect("/entrar");
  return <AceiteDosTermos email={conta.email} proximo={proximo} />;
}
