import { z } from "zod";

const esquema = z.object({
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
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  TERMOS_USO_VERSAO: z.string().min(1).default("1"),
  POLITICA_PRIVACIDADE_VERSAO: z.string().min(1).default("1"),
  PROXY_CONFIAVEL: z.coerce.boolean().default(false),
});

export type Config = z.infer<typeof esquema>;

// Falha na subida com configuração inválida (CODING_STANDARDS.md, "Configuração e segredos").
export const carregarConfig = (env: NodeJS.ProcessEnv): Config => esquema.parse(env);
