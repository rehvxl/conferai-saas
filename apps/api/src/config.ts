import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Config = z.infer<typeof esquema>;

// Falha na subida com configuração inválida (CODING_STANDARDS.md, "Configuração e segredos").
export const carregarConfig = (env: NodeJS.ProcessEnv): Config => esquema.parse(env);
