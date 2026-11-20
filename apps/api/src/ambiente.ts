import type { Contas } from "./contas/index.ts";
import type { SessaoDaConta } from "./contas/sessao.ts";
import type { Logger } from "./logs.ts";

// Variáveis do contexto do Hono, preenchidas pelos middlewares de requisição.
// `contaId` e `conta` só existem depois de `exigirConta`; o `contaId` nunca vem do corpo ou da URL.
export type Ambiente = {
  Variables: {
    requestId: string;
    log: Logger;
    contas: Contas;
    contaId: string;
    conta: SessaoDaConta["conta"];
  };
};
