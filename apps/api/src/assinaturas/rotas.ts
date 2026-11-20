import { ProblemaSchema, SessaoExternaSchema } from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const sessaoRequerida = [{ sessao: [] }];
const sessaoExterna = (descricao: string) => ({
  description: descricao,
  content: { "application/json": { schema: SessaoExternaSchema } },
});

const rotas = {
  checkout: createRoute({
    method: "post",
    path: "/contas/eu/assinatura/checkout",
    tags: ["assinaturas"],
    summary: "Abre o checkout do Stripe para assinar o Plano Pro (R$ 99 por mês)",
    security: sessaoRequerida,
    responses: {
      200: sessaoExterna("Endereço do checkout, onde levar o contador"),
      401: problema("Sem sessão"),
      409: problema("A Conta já tem Assinatura"),
      502: problema("O Stripe não respondeu"),
      503: problema("Stripe não configurado"),
    },
  }),
  portal: createRoute({
    method: "post",
    path: "/contas/eu/assinatura/portal",
    tags: ["assinaturas"],
    summary: "Abre o portal do assinante: cartão, faturas e cancelamento",
    security: sessaoRequerida,
    responses: {
      200: sessaoExterna("Endereço do portal, onde levar o contador"),
      401: problema("Sem sessão"),
      409: problema("A Conta não tem Assinatura"),
      502: problema("O Stripe não respondeu"),
      503: problema("Stripe não configurado"),
    },
  }),
  webhook: createRoute({
    method: "post",
    path: "/webhooks/stripe",
    tags: ["assinaturas"],
    summary: "Recebe os eventos do Stripe. Só aceita corpo assinado com o segredo do webhook",
    responses: {
      200: {
        description: "Evento aplicado, repetido ou ignorado",
        content: { "application/json": { schema: z.object({ recebido: z.literal(true) }) } },
      },
      400: problema("Assinatura do evento inválida ou corpo malformado"),
      503: problema("Stripe não configurado"),
    },
  }),
};

export const registrarAssinaturas = (app: OpenAPIHono<Ambiente>) => {
  app.use("/contas/eu/assinatura/*", exigirConta);

  app.openapi(rotas.checkout, async (c) =>
    c.json(await c.get("assinaturas").iniciarCheckout(c.get("contaId"), c.get("conta").email), 200),
  );

  app.openapi(rotas.portal, async (c) =>
    c.json(await c.get("assinaturas").abrirPortal(c.get("contaId")), 200),
  );

  // Sem sessão nem cookie: quem autentica é a assinatura do Stripe sobre o corpo bruto.
  app.openapi(rotas.webhook, async (c) => {
    await c
      .get("assinaturas")
      .processarWebhook(await c.req.text(), c.req.header("stripe-signature"));
    return c.json({ recebido: true as const }, 200);
  });
};
