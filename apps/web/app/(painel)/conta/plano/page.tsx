import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaPlano } from "../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../../dominio/api";
import { obterAssinatura, obterUso } from "../../../../dominio/fonte";
import { obterPlanoDaConta } from "../../../../dominio/fonte-api";
import { obterProvedores } from "../../../../dominio/sessao";
import { simulado } from "../../../../prototipo/simulado";
import { assinar, gerenciarAssinatura } from "./acoes";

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
  // Integrada à API (`API_URL`): Plano, Assinatura e uso reais, sem estados simulados. `?checkout=` é o
  // retorno do Stripe (sucesso, cancelado) ou o erro ao abri-lo.
  if (apiIntegrada()) {
    const [
      { assinatura, assinaturaDisponivel, uso, plano, situacao },
      { simulado: stripeSimulado },
    ] = await Promise.all([obterPlanoDaConta(params.checkout === "sucesso"), obterProvedores()]);
    const acimaDoLimite =
      plano === "gratuito" &&
      [uso.empresas, uso.classificacoes, uso.simulacoes].some(
        (u) => u.limite !== null && u.usadas > u.limite,
      );
    return (
      <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
        <CabecalhoPagina titulo="Plano e uso" />
        <TelaPlano
          assinatura={assinatura}
          uso={uso}
          estado="completo"
          simulado="completo"
          integrado={{
            situacao,
            acimaDoLimite,
            assinaturaDisponivel,
            simulado: stripeSimulado,
            checkout: params.checkout,
            assinar,
            gerenciar: gerenciarAssinatura,
          }}
        />
      </div>
    );
  }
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
