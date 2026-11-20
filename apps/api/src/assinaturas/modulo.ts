import { z } from "zod";
import { ganchosLgpdAssinaturas } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { opcional } from "../opcional.ts";
import type { PortaStripe } from "./porta-stripe.ts";
import { registrarAssinaturas } from "./rotas.ts";
import { type Assinaturas, type ConfigAssinaturas, criarAssinaturas } from "./servico.ts";
import { PRECO_SIMULADO, SEGREDO_SIMULADO } from "./simulado.ts";
import { criarStripeHttp } from "./stripe-http.ts";

declare module "../modulo.ts" {
  interface DependenciasDosModulos {
    // Preço e segredo do webhook; sem isso (ou sem `portas.stripe`) a Assinatura fica indisponível.
    assinaturas?: Pick<ConfigAssinaturas, "precoPro" | "segredoDoWebhook">;
  }
  interface ServicosDosModulos {
    assinaturas: Assinaturas;
  }
}
declare module "../portas.ts" {
  interface Portas {
    stripe?: PortaStripe;
  }
}

// Stripe (Assinatura do Pro): as três juntas ou nenhuma. Sem elas a Assinatura fica indisponível e o botão
// de assinar fica desabilitado. Só chaves de teste por enquanto (revisão jurídica antes da primeira cobrança).
const ambiente = z
  .object({
    STRIPE_SECRET_KEY: opcional(
      z
        .string()
        .regex(/^(sk|rk)_test_/, "use uma chave de teste do Stripe (sk_test_... ou rk_test_...)"),
    ),
    STRIPE_WEBHOOK_SECRET: opcional(z.string().startsWith("whsec_")),
    STRIPE_PRECO_PRO: opcional(z.string().startsWith("price_")),
    // Só para o e2e apontar o Stripe para um servidor local de mentira.
    STRIPE_API_URL: opcional(z.url()),
  })
  .refine(
    (c) =>
      [c.STRIPE_SECRET_KEY, c.STRIPE_WEBHOOK_SECRET, c.STRIPE_PRECO_PRO].filter(Boolean).length %
        3 ===
      0,
    {
      message: "STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET e STRIPE_PRECO_PRO vão juntas ou nenhuma",
    },
  );

export const moduloAssinaturas = definirModulo({
  nome: "assinaturas",
  ambiente,
  portas: (env) => ({
    stripe: env.STRIPE_SECRET_KEY
      ? criarStripeHttp(env.STRIPE_SECRET_KEY, env.STRIPE_API_URL)
      : undefined,
  }),
  dependencias: (env) => ({
    assinaturas:
      env.STRIPE_PRECO_PRO && env.STRIPE_WEBHOOK_SECRET
        ? { precoPro: env.STRIPE_PRECO_PRO, segredoDoWebhook: env.STRIPE_WEBHOOK_SECRET }
        : undefined,
  }),
  criar: ({ db, log, portas, agora, dependencias, servicos }) => {
    const { contas, simulados } = servicos;
    const urlWeb = dependencias.contas.urlWeb;
    return criarAssinaturas({
      db,
      log,
      contas,
      email: portas.email,
      stripe: simulados ? simulados.stripe.porta : portas.stripe,
      config: simulados
        ? { precoPro: PRECO_SIMULADO, segredoDoWebhook: SEGREDO_SIMULADO, urlWeb }
        : dependencias.assinaturas && { ...dependencias.assinaturas, urlWeb },
      agora,
    });
  },
  rotas: (app) => registrarAssinaturas(app),
  ...ganchosLgpdAssinaturas,
});
