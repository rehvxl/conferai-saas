import type { SessaoDaConta } from "./contas/sessao.ts";
import type { Logger } from "./logs.ts";
import type { ServicosDosModulos } from "./modulo.ts";

// Variáveis do contexto do Hono, preenchidas pelos middlewares de requisição; os serviços dos módulos
// (`ServicosDosModulos`) entram todos pelo nome do módulo.
// `contaId` e `conta` só existem depois de `exigirConta`; o `contaId` nunca vem do corpo ou da URL.
export type Ambiente = {
  Variables: {
    requestId: string;
    log: Logger;
    contaId: string;
    conta: SessaoDaConta["conta"];
    // Preenchido nas rotas LGPD que exigem reautenticação recente (login só com Google).
    sessaoDetalhe: { atualizadaEm: Date };
  } & ServicosDosModulos;
};
