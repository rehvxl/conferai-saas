// Cliente do uso e custo de IA (AD2) na API. Só no servidor: depende da sessão da requisição. Cada resposta é
// validada pelo esquema do contrato; a tradução para o formato do protótipo fica em `fonte-api.ts`.
import {
  DetalheUsoIaDaContaSchema,
  ListaContasUsoIaDoAdminSchema,
  OrcamentoIaDaContaSchema,
  ResumoUsoIaDoAdminSchema,
} from "@conferai/contratos";
import { chamar } from "./api";

export const resumoDoUsoDeIa = () =>
  chamar(ResumoUsoIaDoAdminSchema, "/admin/uso/resumo", {}, { sessao: true });

export const listarUsoDeIa = (f: { pagina: number; ordem: "uso" | "custo" }) =>
  chamar(
    ListaContasUsoIaDoAdminSchema,
    "/admin/uso/contas",
    { pagina: f.pagina, tamanhoPagina: 10, ordem: f.ordem },
    { sessao: true },
  );

export const detalheDoUsoDeIa = (contaId: string) =>
  chamar(
    DetalheUsoIaDaContaSchema,
    `/admin/uso/contas/${encodeURIComponent(contaId)}`,
    {},
    { sessao: true },
  );

// `null` volta ao padrão do Plano.
export const ajustarOrcamentoDeIa = (contaId: string, limiteUsd: number | null) =>
  chamar(
    OrcamentoIaDaContaSchema,
    `/admin/uso/contas/${encodeURIComponent(contaId)}/orcamento`,
    {},
    { sessao: true, metodo: "PUT", corpo: { limiteUsd } },
  );
