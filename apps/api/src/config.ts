import { z } from "zod";
import type { Intersecao, Modulo } from "./modulo.ts";
import { modulos } from "./modulos.ts";
import { opcional } from "./opcional.ts";

// O que é do processo, não de um módulo. As variáveis de cada módulo moram no `ambiente` do `modulo.ts` dele.
const nucleo = z.object({
  DATABASE_URL: z.string().min(1),
  API_URL: z.url().default("http://localhost:3001"),
  WEB_URL: z.url().default("http://localhost:3000"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  NODE_ENV: opcional(z.string()),
});

export type Nucleo = z.output<typeof nucleo>;

type SaidaDoEsquema<M> = M extends { ambiente?: infer A extends z.ZodType } ? z.output<A> : never;
export type Config = Nucleo & Intersecao<SaidaDoEsquema<(typeof modulos)[number]>>;

// Lê o ambiente com o esquema do núcleo e o de cada módulo; os erros de todos saem juntos.
export const lerAmbiente = (
  env: NodeJS.ProcessEnv,
  esquemas: readonly z.ZodType[],
): Record<string, unknown> => {
  const resultados = esquemas.map((esquema) => esquema.safeParse(env));
  const issues = resultados.flatMap((r) => (r.success ? [] : r.error.issues));
  if (issues.length > 0) throw new z.ZodError(issues);
  return Object.assign({}, ...resultados.map((r) => r.data));
};

// Falha na subida com configuração inválida (CODING_STANDARDS.md, "Configuração e segredos").
export const carregarConfig = (
  env: NodeJS.ProcessEnv,
  lista: readonly Modulo[] = modulos,
): Config =>
  lerAmbiente(env, [nucleo, ...lista.flatMap((m) => (m.ambiente ? [m.ambiente] : []))]) as Config;
