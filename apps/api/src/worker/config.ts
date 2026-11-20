import { hostname } from "node:os";
import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  WORKER_ID: z.string().default(hostname()),
  WORKER_POLL_MS: z.coerce.number().int().min(250).default(2_000),
  RECEITA_BASE_URL: z
    .string()
    .url()
    .default("https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo"),
  SINCRONIZACAO_CRON_UTC_HORA: z.coerce.number().int().min(0).max(23).default(9),
});

export type ConfigWorker = z.infer<typeof esquema>;

export const carregarConfigWorker = (env: NodeJS.ProcessEnv): ConfigWorker => esquema.parse(env);
