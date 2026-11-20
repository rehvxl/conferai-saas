import { serve } from "@hono/node-server";
import postgres from "postgres";
import { criarApp } from "./app.ts";
import { criarStripeHttp } from "./assinaturas/index.ts";
import { aplicarMigracoes } from "./banco/migrar.ts";
import { carregarConfig } from "./config.ts";
import { criarGoogleSimulado } from "./contas/index.ts";
import { criarEmailSmtp } from "./email/smtp.ts";
import { criarFonteCnpjBrasilApi } from "./empresas-atendidas/index.ts";
import { criarLogger } from "./logs.ts";

const config = carregarConfig(process.env);
const log = criarLogger(config.LOG_LEVEL);
if (config.PROVEDORES_SIMULADOS)
  log.warn("PROVEDORES_SIMULADOS ligado: Google e Stripe são simulados, sem credenciais reais");
const googleSimulado = config.PROVEDORES_SIMULADOS ? criarGoogleSimulado() : undefined;
googleSimulado?.instalar();
const sql = postgres(config.DATABASE_URL);
await aplicarMigracoes(sql);
const app = criarApp({
  sql,
  log,
  portas: {
    email: criarEmailSmtp(config.SMTP_URL, config.EMAIL_REMETENTE),
    cnpj: criarFonteCnpjBrasilApi({ url: config.FONTE_CNPJ_URL, log }),
    stripe: config.STRIPE_SECRET_KEY
      ? criarStripeHttp(config.STRIPE_SECRET_KEY, config.STRIPE_API_URL)
      : undefined,
  },
  assinaturas:
    config.STRIPE_PRECO_PRO && config.STRIPE_WEBHOOK_SECRET
      ? { precoPro: config.STRIPE_PRECO_PRO, segredoDoWebhook: config.STRIPE_WEBHOOK_SECRET }
      : undefined,
  contas: {
    segredo: config.BETTER_AUTH_SECRET,
    urlApi: config.API_URL,
    urlWeb: config.WEB_URL,
    administradores: config.ADMIN_EMAILS,
    termosUsoVersao: config.TERMOS_USO_VERSAO,
    politicaPrivacidadeVersao: config.POLITICA_PRIVACIDADE_VERSAO,
    proxyConfiavel: config.PROXY_CONFIAVEL,
  },
  provedoresSimulados: googleSimulado && { google: googleSimulado },
  provedoresSociais:
    config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: config.GOOGLE_CLIENT_ID, clientSecret: config.GOOGLE_CLIENT_SECRET } }
      : undefined,
});

serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  log.info({ porta: port }, "api ouvindo");
});
