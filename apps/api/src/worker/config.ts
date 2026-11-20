import { hostname } from "node:os";
import { z } from "zod";
import { lerAmbiente } from "../config.ts";
import type { Intersecao, Modulo } from "../modulo.ts";
import { modulos } from "../modulos.ts";

// O que é do processo do worker; as variáveis de cada módulo moram no `worker.ambiente` do `modulo.ts` dele.
const nucleo = z.object({
  DATABASE_URL: z.string().min(1),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  WORKER_ID: z.string().default(hostname()),
  WORKER_POLL_MS: z.coerce.number().int().min(250).default(2_000),
});

type Nucleo = z.output<typeof nucleo>;
type SaidaDoEsquema<M> = M extends { worker?: { ambiente?: infer B extends z.ZodType } }
  ? z.output<B>
  : never;
export type ConfigWorker = Nucleo & Intersecao<SaidaDoEsquema<(typeof modulos)[number]>>;

export const carregarConfigWorker = (
  env: NodeJS.ProcessEnv,
  lista: readonly Modulo[] = modulos,
): ConfigWorker =>
  lerAmbiente(env, [
    nucleo,
    ...lista.flatMap((m) => (m.worker?.ambiente ? [m.worker.ambiente] : [])),
  ]) as ConfigWorker;
