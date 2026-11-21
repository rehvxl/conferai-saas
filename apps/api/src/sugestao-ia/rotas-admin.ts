import {
  AdminUsoContaQuerySchema,
  AdminUsoQuerySchema,
  AjustarOrcamentoIaSchema,
  DetalheUsoIaDaContaSchema,
  ListaContasUsoIaDoAdminSchema,
  OrcamentoIaDaContaSchema,
  ProblemaSchema,
  ResumoUsoIaDoAdminSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirAdministrador, exigirConta } from "../contas/index.ts";
import type { AdminUsoIa } from "./admin.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const ContaIdParam = z.object({ contaId: z.string().min(1) });
const tags = ["admin"];

const rotas = {
  resumo: createRoute({
    method: "get",
    path: "/admin/uso/resumo",
    tags,
    summary: "Visão geral do mês: Contas por Plano, Classificações, uso de IA e custo (AD2)",
    security: sessaoRequerida,
    request: { query: AdminUsoContaQuerySchema },
    responses: {
      200: {
        description: "Agregados do mês",
        content: { "application/json": { schema: ResumoUsoIaDoAdminSchema } },
      },
      401: problema("Sem sessão"),
      404: problema("Quem não é o dono do produto recebe não encontrado"),
    },
  }),
  contas: createRoute({
    method: "get",
    path: "/admin/uso/contas",
    tags,
    summary: "Contas com uso e custo de IA no mês, ordenáveis e paginadas (AD2)",
    security: sessaoRequerida,
    request: { query: AdminUsoQuerySchema },
    responses: {
      200: {
        description: "Página de Contas",
        content: { "application/json": { schema: ListaContasUsoIaDoAdminSchema } },
      },
      401: problema("Sem sessão"),
      404: problema("Quem não é o dono do produto recebe não encontrado"),
    },
  }),
  detalhe: createRoute({
    method: "get",
    path: "/admin/uso/contas/{contaId}",
    tags,
    summary: "Detalhe de uma Conta no mês com série diária de chamadas e custo (AD2)",
    security: sessaoRequerida,
    request: { params: ContaIdParam, query: AdminUsoContaQuerySchema },
    responses: {
      200: {
        description: "Uso de IA da Conta",
        content: { "application/json": { schema: DetalheUsoIaDaContaSchema } },
      },
      401: problema("Sem sessão"),
      404: problema("Conta inexistente ou quem chama não é o dono do produto"),
    },
  }),
  orcamento: createRoute({
    method: "put",
    path: "/admin/uso/contas/{contaId}/orcamento",
    tags,
    summary: "Ajusta o orçamento mensal de IA da Conta ou volta ao padrão do Plano (AD2)",
    security: sessaoRequerida,
    request: { params: ContaIdParam, body: json(AjustarOrcamentoIaSchema) },
    responses: {
      200: {
        description: "Orçamento atualizado",
        content: { "application/json": { schema: OrcamentoIaDaContaSchema } },
      },
      400: problema("Dados inválidos"),
      401: problema("Sem sessão"),
      404: problema("Conta inexistente ou quem chama não é o dono do produto"),
    },
  }),
};

export const registrarAdminUsoIa = (app: OpenAPIHono<Ambiente>, admin: AdminUsoIa) => {
  app.use("/admin/uso/*", exigirConta, exigirAdministrador);

  app.openapi(rotas.resumo, async (c) =>
    c.json(await admin.resumo(c.req.valid("query").periodo), 200),
  );

  app.openapi(rotas.contas, async (c) => {
    const q = c.req.valid("query");
    return c.json(
      await admin.listarContas({
        periodo: q.periodo,
        plano: q.plano,
        ordem: q.ordem,
        pagina: q.pagina,
        tamanhoPagina: q.tamanhoPagina,
      }),
      200,
    );
  });

  app.openapi(rotas.detalhe, async (c) => {
    const { contaId } = c.req.valid("param");
    return c.json(await admin.detalheConta(contaId, c.req.valid("query").periodo), 200);
  });

  app.openapi(rotas.orcamento, async (c) => {
    const { contaId } = c.req.valid("param");
    const corpo = await admin.ajustarOrcamento(
      c.get("contaId"),
      contaId,
      c.req.valid("json").limiteUsd,
    );
    return c.json(corpo, 200);
  });
};
