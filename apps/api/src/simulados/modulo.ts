import { z } from "zod";
import { criarStripeSimulado, type StripeSimulado } from "../assinaturas/simulado.ts";
import { criarGoogleSimulado, type GoogleSimulado } from "../contas/google-simulado.ts";
import { definirModulo } from "../modulo.ts";
import { opcional } from "../opcional.ts";
import { registrarProvedoresSimulados } from "./rotas.ts";

declare module "../modulo.ts" {
  interface DependenciasDosModulos {
    // Modo de desenvolvimento (`PROVEDORES_SIMULADOS`): Google e Stripe locais, no lugar dos reais. `google` é o
    // simulador já instalado no `fetch`; o Stripe simulado entrega webhooks assinados à própria API.
    provedoresSimulados?: { google: GoogleSimulado };
  }
  interface ServicosDosModulos {
    simulados: { google: GoogleSimulado; stripe: StripeSimulado } | undefined;
  }
}

// Lê também as variáveis que decidem o padrão (`NODE_ENV` e as credenciais reais), mas devolve só o modo.
const ambiente = z
  .object({
    NODE_ENV: opcional(z.string()),
    // Google e Stripe simulados, para usar o produto sem credenciais reais. Padrão: ligado em desenvolvimento
    // (fora de produção e sem credenciais reais configuradas); a API recusa subir com ele em produção.
    PROVEDORES_SIMULADOS: opcional(z.enum(["true", "false"]).transform((v) => v === "true")),
    GOOGLE_CLIENT_ID: opcional(z.string()),
    STRIPE_SECRET_KEY: opcional(z.string()),
  })
  .refine((c) => !(c.PROVEDORES_SIMULADOS && c.NODE_ENV === "production"), {
    message: "PROVEDORES_SIMULADOS não pode ficar ligado em produção (NODE_ENV=production)",
    path: ["PROVEDORES_SIMULADOS"],
  })
  .transform((c) => ({
    PROVEDORES_SIMULADOS:
      c.PROVEDORES_SIMULADOS ??
      (c.NODE_ENV !== "production" && !c.GOOGLE_CLIENT_ID && !c.STRIPE_SECRET_KEY),
  }));

export const moduloSimulados = definirModulo({
  nome: "simulados",
  ambiente,
  dependencias: (env, { log }) => {
    if (!env.PROVEDORES_SIMULADOS) return {};
    log.warn("PROVEDORES_SIMULADOS ligado: Google e Stripe são simulados, sem credenciais reais");
    const google = criarGoogleSimulado();
    google.instalar();
    return { provedoresSimulados: { google } };
  },
  criar: ({ db, agora, dependencias, servicos }) => {
    if (!dependencias.provedoresSimulados) return undefined;
    return {
      google: dependencias.provedoresSimulados.google,
      stripe: criarStripeSimulado({
        db,
        urlWeb: dependencias.contas.urlWeb,
        // O simulador só chama a Assinatura quando uma página simulada age, com ela já criada.
        webhook: (corpo, assinatura) => servicos.assinaturas.processarWebhook(corpo, assinatura),
        agora,
      }),
    };
  },
  rotas: (app, { servicos }) => {
    if (servicos.simulados) registrarProvedoresSimulados(app, servicos.simulados);
  },
});
