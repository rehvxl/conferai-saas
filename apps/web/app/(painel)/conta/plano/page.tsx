import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaPlano } from "../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { obterAssinatura, obterUso } from "../../../../dominio/fonte";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Plano e uso" };

// Estados da Assinatura (13.4) e das regiões; `?simular=` escolhe um, na integração vem do Stripe.
const estadosDoPlano = [
  { valor: "completo", rotulo: "Pro ativo" },
  { valor: "gratuito", rotulo: "Gratuito" },
  { valor: "limite", rotulo: "Gratuito no limite" },
  { valor: "gratuito-acima-do-limite", rotulo: "Gratuito acima do limite" },
  { valor: "processando", rotulo: "Processando" },
  { valor: "checkout-cancelado", rotulo: "Checkout cancelado" },
  { valor: "pagamento-pendente", rotulo: "Pagamento pendente" },
  { valor: "pro-cancelado", rotulo: "Pro cancelado" },
  { valor: "conta-de-teste", rotulo: "Conta de teste" },
  { valor: "carregando", rotulo: "Carregando" },
  { valor: "erro", rotulo: "Erro" },
];
const validos = estadosDoPlano.map((e) => e.valor);

export default async function Plano({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const s = simulado(params, validos);
  const chave =
    s === "completo"
      ? "pro-ativo"
      : s === "limite" || s === "gratuito-acima-do-limite" || s === "checkout-cancelado"
        ? "gratuito"
        : s;
  const [assinatura, uso] = await Promise.all([
    obterAssinatura(chave),
    obterUso(s === "limite" ? "gratuito" : s),
  ]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo base="/conta/plano" params={params} estados={estadosDoPlano} />
      <CabecalhoPagina titulo="Plano e uso" />
      <TelaPlano
        assinatura={assinatura}
        uso={uso}
        estado={s === "carregando" || s === "erro" ? s : "completo"}
        simulado={s}
      />
    </div>
  );
}
