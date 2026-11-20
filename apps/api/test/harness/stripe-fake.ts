import { createHmac } from "node:crypto";
import type { PortaStripe } from "../../src/assinaturas/index.ts";

export const SEGREDO_DO_WEBHOOK = "whsec_segredo_de_teste";
export const PRECO_PRO = "price_pro_teste";

type Pedido<K extends keyof PortaStripe> = Parameters<PortaStripe[K]>[0];

// Fake da porta do Stripe: guarda o que o Conferai pediu e devolve endereços fixos. Nenhum teste fala com o
// Stripe; os eventos de webhook são montados e assinados pelo próprio teste.
export const criarStripeFake = () => {
  const checkouts: Pedido<"criarSessaoDeCheckout">[] = [];
  const portais: Pedido<"criarSessaoDoPortal">[] = [];
  let falhar = false;
  const porta: PortaStripe = {
    criarSessaoDeCheckout: async (pedido) => {
      if (falhar) throw new Error("stripe fora do ar");
      checkouts.push(pedido);
      return { url: `https://checkout.stripe.teste/${pedido.contaId}` };
    },
    criarSessaoDoPortal: async (pedido) => {
      if (falhar) throw new Error("stripe fora do ar");
      portais.push(pedido);
      return { url: `https://portal.stripe.teste/${pedido.clienteId}` };
    },
  };
  return {
    porta,
    checkouts,
    portais,
    fora: (v: boolean) => {
      falhar = v;
    },
  };
};

export type DadosDaAssinatura = {
  contaId?: string;
  clienteId?: string;
  assinaturaId?: string;
  status?: string;
  cancelaNoFimDoPeriodo?: boolean;
  // Instantes em segundos (Unix), como o Stripe os manda.
  fimDoPeriodo?: number;
};

// Evento `customer.subscription.*` no formato do Stripe (versão nova: o fim do período vem no item).
export const eventoDeAssinatura = (
  tipo: "created" | "updated" | "deleted",
  d: DadosDaAssinatura & { id?: string; created: number },
) => ({
  id: d.id ?? `evt_${tipo}_${d.created}`,
  type: `customer.subscription.${tipo}`,
  created: d.created,
  data: {
    object: {
      id: d.assinaturaId ?? "sub_1",
      customer: d.clienteId ?? "cus_1",
      status: d.status ?? "active",
      cancel_at_period_end: d.cancelaNoFimDoPeriodo ?? false,
      items: { data: [{ current_period_end: d.fimDoPeriodo }] },
      metadata: d.contaId ? { contaId: d.contaId } : {},
    },
  },
});

// Cabeçalho `Stripe-Signature` válido para o corpo, como o Stripe (ou `stripe listen`) o monta.
export const assinarCorpo = (corpo: string, segredo = SEGREDO_DO_WEBHOOK, instante: number) =>
  `t=${instante},v1=${createHmac("sha256", segredo).update(`${instante}.${corpo}`).digest("hex")}`;
