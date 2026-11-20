import type { PortaStripe } from "./porta-stripe.ts";

const TEMPO_MAXIMO_MS = 15_000;

// Stripe pela API REST (corpo `application/x-www-form-urlencoded`): são só duas chamadas, não vale o SDK.
// `urlBase` existe para o e2e apontar para um Stripe de mentira local.
export const criarStripeHttp = (
  chaveSecreta: string,
  urlBase = "https://api.stripe.com",
): PortaStripe => {
  const deletar = async (caminho: string) => {
    const resposta = await fetch(new URL(caminho, urlBase), {
      method: "DELETE",
      headers: { authorization: `Bearer ${chaveSecreta}` },
      signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
    });
    const corpo = (await resposta.json().catch(() => null)) as {
      error?: { type?: string; code?: string };
    } | null;
    if (!resposta.ok)
      throw new Error(
        `Stripe respondeu ${resposta.status} (${corpo?.error?.type ?? "?"}/${corpo?.error?.code ?? "?"})`,
      );
  };

  const postar = async (caminho: string, campos: [string, string][]) => {
    const resposta = await fetch(new URL(caminho, urlBase), {
      method: "POST",
      headers: {
        authorization: `Bearer ${chaveSecreta}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(campos),
      signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
    });
    const corpo = (await resposta.json().catch(() => null)) as {
      url?: unknown;
      error?: { type?: string; code?: string };
    } | null;
    // O erro do Stripe pode citar dado da Conta: só tipo e código vão para o log.
    if (!resposta.ok || typeof corpo?.url !== "string")
      throw new Error(
        `Stripe respondeu ${resposta.status} (${corpo?.error?.type ?? "?"}/${corpo?.error?.code ?? "?"})`,
      );
    return { url: corpo.url };
  };

  return {
    criarSessaoDeCheckout: (p) =>
      postar("/v1/checkout/sessions", [
        ["mode", "subscription"],
        ["line_items[0][price]", p.precoId],
        ["line_items[0][quantity]", "1"],
        ["client_reference_id", p.contaId],
        // É este metadado que liga os eventos da Assinatura à Conta.
        ["subscription_data[metadata][contaId]", p.contaId],
        ...(p.clienteId
          ? ([["customer", p.clienteId]] as [string, string][])
          : [["customer_email", p.email] as [string, string]]),
        ["success_url", p.urlSucesso],
        ["cancel_url", p.urlCancelamento],
      ]),
    criarSessaoDoPortal: (p) =>
      postar("/v1/billing_portal/sessions", [
        ["customer", p.clienteId],
        ["return_url", p.urlRetorno],
      ]),
    cancelarAssinatura: (assinaturaStripeId) => deletar(`/v1/subscriptions/${assinaturaStripeId}`),
  };
};
