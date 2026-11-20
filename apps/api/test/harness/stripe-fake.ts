import type { PortaStripe } from "../../src/assinaturas/index.ts";
import { assinarCorpo as assinar } from "../../src/assinaturas/simulado.ts";

export const SEGREDO_DO_WEBHOOK = "whsec_segredo_de_teste";
export const PRECO_PRO = "price_pro_teste";

type Pedido<K extends keyof PortaStripe> = Parameters<PortaStripe[K]>[0];

// Fake da porta do Stripe: guarda o que o Conferai pediu e devolve endereços fixos. Nenhum teste fala com o
// Stripe; os eventos de webhook são montados e assinados pelo próprio teste.
export const criarStripeFake = () => {
  const checkouts: Pedido<"criarSessaoDeCheckout">[] = [];
  const portais: Pedido<"criarSessaoDoPortal">[] = [];
  const cancelamentos: string[] = [];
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
    cancelarAssinatura: async (assinaturaStripeId) => {
      if (falhar) throw new Error("stripe fora do ar");
      cancelamentos.push(assinaturaStripeId);
    },
  };
  return {
    porta,
    checkouts,
    portais,
    cancelamentos,
    fora: (v: boolean) => {
      falhar = v;
    },
  };
};

// Os eventos assinados são os mesmos do Stripe simulado do modo `PROVEDORES_SIMULADOS`.
export { type DadosDaAssinatura, eventoDeAssinatura } from "../../src/assinaturas/simulado.ts";

export const assinarCorpo = (corpo: string, segredo = SEGREDO_DO_WEBHOOK, instante: number) =>
  assinar(corpo, segredo, instante);
