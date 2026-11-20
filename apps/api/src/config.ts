import { z } from "zod";

// Variável opcional: vazia (`NOME=` no .env) vale como ausente.
const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), s.optional());

const esquema = z
  .object({
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    API_URL: z.url().default("http://localhost:3001"),
    WEB_URL: z.url().default("http://localhost:3000"),
    SMTP_URL: z.string().min(1).default("smtp://localhost:1025"),
    EMAIL_REMETENTE: z.string().min(1).default("Conferai <nao-responder@conferai.com.br>"),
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
    // Fonte pública de dados cadastrais do CNPJ (BrasilAPI, gratuita e sem chave).
    FONTE_CNPJ_URL: z.url().default("https://brasilapi.com.br"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    TERMOS_USO_VERSAO: z.string().min(1).default("1"),
    POLITICA_PRIVACIDADE_VERSAO: z.string().min(1).default("1"),
    PROXY_CONFIAVEL: z.coerce.boolean().default(false),
    NODE_ENV: opcional(z.string()),
    // Google e Stripe simulados, para usar o produto sem credenciais reais. Padrão: ligado em desenvolvimento
    // (fora de produção e sem credenciais reais configuradas); a API recusa subir com ele em produção.
    PROVEDORES_SIMULADOS: opcional(z.enum(["true", "false"]).transform((v) => v === "true")),
    // Login com Google: as duas juntas ligam o provedor; sem elas o botão some da web.
    GOOGLE_CLIENT_ID: opcional(z.string()),
    GOOGLE_CLIENT_SECRET: opcional(z.string()),
    // Stripe (Assinatura do Pro): as três juntas ou nenhuma. Sem elas a Assinatura fica indisponível e o botão
    // de assinar fica desabilitado. Só chaves de teste por enquanto (revisão jurídica antes da primeira cobrança).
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
  .refine((c) => !(c.PROVEDORES_SIMULADOS && c.NODE_ENV === "production"), {
    message: "PROVEDORES_SIMULADOS não pode ficar ligado em produção (NODE_ENV=production)",
    path: ["PROVEDORES_SIMULADOS"],
  })
  .refine((c) => !!c.GOOGLE_CLIENT_ID === !!c.GOOGLE_CLIENT_SECRET, {
    message: "GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET andam juntos: defina as duas ou nenhuma",
    path: ["GOOGLE_CLIENT_SECRET"],
  })
  .refine(
    (c) =>
      [c.STRIPE_SECRET_KEY, c.STRIPE_WEBHOOK_SECRET, c.STRIPE_PRECO_PRO].filter(Boolean).length %
        3 ===
      0,
    {
      message: "STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET e STRIPE_PRECO_PRO vão juntas ou nenhuma",
    },
  )
  .transform((c) => ({
    ...c,
    PROVEDORES_SIMULADOS:
      c.PROVEDORES_SIMULADOS ??
      (c.NODE_ENV !== "production" && !c.GOOGLE_CLIENT_ID && !c.STRIPE_SECRET_KEY),
  }));

export type Config = z.infer<typeof esquema>;

// Falha na subida com configuração inválida (CODING_STANDARDS.md, "Configuração e segredos").
export const carregarConfig = (env: NodeJS.ProcessEnv): Config => esquema.parse(env);
