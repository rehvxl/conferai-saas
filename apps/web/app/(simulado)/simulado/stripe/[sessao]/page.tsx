import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CheckoutStripe,
  PortalSemAssinatura,
  PortalStripe,
} from "../../../../../componentes/telas/simulado";
import { ErroDaApi, simulados } from "../../../../../dominio/api";
import { um } from "../../../../../prototipo/params";
import { agir } from "./acoes";

export const metadata: Metadata = { title: "Stripe simulado" };

// A mesma rota serve o checkout e o portal do assinante: a API diz de qual dos dois é a sessão.
export default async function StripeSimulado({
  params,
  searchParams,
}: {
  params: Promise<{ sessao: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { sessao } = await params;
  const recusado = um((await searchParams).recusado) === "1";
  let dados: Awaited<ReturnType<typeof simulados.sessaoStripe>>;
  try {
    dados = await simulados.sessaoStripe(sessao);
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    if (erro.status === 409) return <PortalSemAssinatura voltar="/conta/plano" />;
    notFound();
  }
  if (dados.tipo === "checkout")
    return (
      <CheckoutStripe
        email={dados.email ?? ""}
        voltar={dados.urlVoltar}
        recusado={recusado}
        aprovar={agir.bind(null, sessao, "aprovar")}
      />
    );
  if (!dados.assinatura) notFound();
  return (
    <PortalStripe
      assinatura={dados.assinatura}
      voltar={dados.urlVoltar}
      recusado={recusado}
      cancelar={agir.bind(null, sessao, "cancelar-assinatura")}
      trocarCartao={agir.bind(null, sessao, "trocar-cartao")}
    />
  );
}
