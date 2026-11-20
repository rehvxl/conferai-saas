import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { Logger } from "../logs.ts";
import type { Portas } from "../portas.ts";
import { emailDeConfirmacao, emailDeRedefinicao } from "./emails.ts";
import { conta, credencial, sessao, verificacao } from "./schema.ts";

export type ConfigContas = {
  segredo: string;
  urlApi: string;
  urlWeb: string;
  // E-mails (minúsculos) do dono do produto: único critério do papel de administrador.
  administradores: string[];
  termosUsoVersao: string;
  politicaPrivacidadeVersao: string;
  proxyConfiavel: boolean;
};

export type DependenciasAuth = {
  db: ReturnType<typeof drizzle>;
  log: Logger;
  email: Portas["email"];
  config: ConfigContas;
  // Ponto de extensão do login com Google (#21): `{ google: { clientId, clientSecret } }`.
  // O callback do provedor sai do handler do Better Auth, que o #21 monta sob `basePath`.
  provedoresSociais?: NonNullable<Parameters<typeof betterAuth>[0]>["socialProviders"];
};

export const BASE_PATH_AUTH = "/contas/auth";

export const criarAuth = ({ db, log, email, config, provedoresSociais }: DependenciasAuth) => {
  // E-mail não pode atrasar nem falhar a resposta (evita revelar se a Conta existe pelo tempo).
  const enviar = (mensagem: Parameters<typeof email.enviar>[0]) =>
    void email.enviar(mensagem).catch((err) => log.error({ err }, "falha ao enviar e-mail"));

  return betterAuth({
    appName: "Conferai",
    baseURL: config.urlApi,
    basePath: BASE_PATH_AUTH,
    secret: config.segredo,
    trustedOrigins: [config.urlWeb],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { conta, sessao, credencial, verificacao },
    }),
    user: {
      modelName: "conta",
      additionalFields: {
        termosAceitosEm: { type: "date", required: false, input: false },
        termosUsoVersaoAceita: { type: "string", required: false, input: false },
        politicaPrivacidadeVersaoAceita: { type: "string", required: false, input: false },
      },
    },
    session: { modelName: "sessao", expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    account: {
      modelName: "credencial",
      // Só liga login social a uma Conta existente quando o provedor garante o e-mail verificado.
      accountLinking: { enabled: true, trustedProviders: [] },
    },
    verification: { modelName: "verificacao" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) =>
        enviar(
          emailDeRedefinicao(
            user.email,
            user.name,
            `${config.urlWeb}/redefinir-senha?token=${token}`,
          ),
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, token }) =>
        enviar(
          emailDeConfirmacao(
            user.email,
            user.name,
            `${config.urlWeb}/confirmar-email?token=${token}`,
          ),
        ),
    },
    socialProviders: provedoresSociais ?? {},
    databaseHooks: {
      user: {
        create: {
          // O cadastro por e-mail só chega aqui com `aceiteTermos: true` validado pelo contrato.
          before: async (conta, ctx) =>
            ctx?.path === "/sign-up/email"
              ? {
                  data: {
                    ...conta,
                    termosAceitosEm: new Date(),
                    termosUsoVersaoAceita: config.termosUsoVersao,
                    politicaPrivacidadeVersaoAceita: config.politicaPrivacidadeVersao,
                  },
                }
              : undefined,
        },
      },
    },
    advanced: {
      cookiePrefix: "conferai",
      useSecureCookies: config.urlApi.startsWith("https://"),
    },
    // Só a mensagem vai para o log (pino); argumentos do Better Auth podem trazer dado pessoal.
    logger: { level: "warn", log: (nivel, mensagem) => log[nivel]({}, mensagem) },
  });
};

export type Auth = ReturnType<typeof criarAuth>;
