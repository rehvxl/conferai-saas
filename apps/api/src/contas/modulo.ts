import { cors } from "hono/cors";
import { z } from "zod";
import { ganchosLgpdContas } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { opcional } from "../opcional.ts";
import type { ConfigContas, DependenciasAuth } from "./auth.ts";
import { CREDENCIAIS_SIMULADAS } from "./google-simulado.ts";
import { exigirOrigemConfiavel } from "./origem.ts";
import { registrarContas } from "./rotas.ts";
import { type Contas, criarContas } from "./sessao.ts";

type LimitesTentativasContas = Parameters<typeof criarContas>[0]["limitesTentativas"];

declare module "../modulo.ts" {
  interface DependenciasDosModulos {
    contas: ConfigContas;
    limitesTentativas?: LimitesTentativasContas;
    // Login com Google: `{ google: { clientId, clientSecret } }`. Sem isso o provedor fica desligado.
    provedoresSociais?: DependenciasAuth["provedoresSociais"];
  }
  interface ServicosDosModulos {
    contas: Contas;
  }
}

const ambiente = z
  .object({
    // Segredo da sessão (mín. 32 caracteres).
    BETTER_AUTH_SECRET: z.string().min(32),
    // E-mails do dono do produto (separados por vírgula): quem pode usar as rotas de administração.
    ADMIN_EMAILS: z
      .string()
      .default("")
      .transform((v) =>
        v
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean),
      )
      .pipe(z.array(z.email())),
    TERMOS_USO_VERSAO: z.string().min(1).default("1"),
    POLITICA_PRIVACIDADE_VERSAO: z.string().min(1).default("1"),
    PROXY_CONFIAVEL: z.coerce.boolean().default(false),
    // Login com Google: as duas juntas ligam o provedor; sem elas o botão some da web.
    GOOGLE_CLIENT_ID: opcional(z.string()),
    GOOGLE_CLIENT_SECRET: opcional(z.string()),
  })
  .refine((c) => !!c.GOOGLE_CLIENT_ID === !!c.GOOGLE_CLIENT_SECRET, {
    message: "GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET andam juntos: defina as duas ou nenhuma",
    path: ["GOOGLE_CLIENT_SECRET"],
  });

export type { LimitesTentativasContas };

export const moduloContas = definirModulo({
  nome: "contas",
  ambiente,
  dependencias: (env, { nucleo }) => ({
    contas: {
      segredo: env.BETTER_AUTH_SECRET,
      urlApi: nucleo.API_URL,
      urlWeb: nucleo.WEB_URL,
      administradores: env.ADMIN_EMAILS,
      termosUsoVersao: env.TERMOS_USO_VERSAO,
      politicaPrivacidadeVersao: env.POLITICA_PRIVACIDADE_VERSAO,
      proxyConfiavel: env.PROXY_CONFIAVEL,
    },
    provedoresSociais:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : undefined,
  }),
  // A web chama a API de outra origem e precisa enviar o cookie de sessão.
  middleware: (app, { dependencias }) => {
    app.use(cors({ origin: dependencias.contas.urlWeb, credentials: true }));
    app.use(exigirOrigemConfiavel(dependencias.contas.urlWeb));
  },
  criar: ({ db, log, portas, dependencias }) =>
    criarContas({
      db,
      log,
      email: portas.email,
      config: dependencias.contas,
      limitesTentativas: dependencias.limitesTentativas,
      provedoresSociais: dependencias.provedoresSimulados
        ? { google: CREDENCIAIS_SIMULADAS }
        : dependencias.provedoresSociais,
      provedoresSimulados: !!dependencias.provedoresSimulados,
    }),
  rotas: (app) => registrarContas(app),
  ...ganchosLgpdContas,
});
