import type { Logger } from "./logs.ts";

// Variáveis do contexto do Hono, preenchidas pelos middlewares de requisição.
export type Ambiente = { Variables: { requestId: string; log: Logger } };
