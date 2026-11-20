import {
  AtividadeSimplesDetalheSchema,
  AtividadeSimplesQuerySchema,
  AtividadesSimplesQuerySchema,
  ClassificacaoSimplesDetalheSchema,
  ClassificacaoSimplesQuerySchema,
  ListaAtividadesSimplesSchema,
  SimulacaoSimplesEntradaSchema,
  SimulacaoSimplesSchema,
  VersaoTabelasQuerySchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import type { SimplesNacional } from "./servico.ts";

const CodigoParam = z.object({ codigo: z.string().min(1) });

// Leitura e cálculo públicos, como as tabelas (#22): não há dado de Conta nestas rotas. A Simulação não é
// gravada nem consome o limite do Plano; isso entra com o módulo `simulacao`.
export const registrarSimplesNacional = (app: OpenAPIHono<Ambiente>, simples: SimplesNacional) => {
  app.openapi(
    createRoute({
      method: "get",
      path: "/simples-nacional/atividades",
      summary: "Atividades do Simples Nacional vigentes numa data",
      request: { query: AtividadesSimplesQuerySchema },
      responses: {
        200: {
          description: "Atividades (cAtivSN) com a disponibilidade para a configuração informada",
          content: { "application/json": { schema: ListaAtividadesSimplesSchema } },
        },
      },
    }),
    async (c) => {
      const { versaoId, em, data, ...filtros } = c.req.valid("query");
      return c.json(await simples.atividades({ versaoId, em, data }, filtros), 200);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/simples-nacional/atividades/{codigo}",
      summary: "Uma Atividade do Simples Nacional pelo cAtivSN",
      request: { params: CodigoParam, query: AtividadeSimplesQuerySchema },
      responses: {
        200: {
          description: "Atividade encontrada",
          content: { "application/json": { schema: AtividadeSimplesDetalheSchema } },
        },
      },
    }),
    async (c) => {
      const { versaoId, em, data, ...filtros } = c.req.valid("query");
      return c.json(
        await simples.atividade(c.req.valid("param").codigo, { versaoId, em, data }, filtros),
        200,
      );
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/simples-nacional/classificacoes/{codigo}",
      summary: "Classificação (cClassTrib) vigente numa data, com o efeito dela na receita bruta",
      request: { params: CodigoParam, query: ClassificacaoSimplesQuerySchema },
      responses: {
        200: {
          description: "Classificação encontrada",
          content: { "application/json": { schema: ClassificacaoSimplesDetalheSchema } },
        },
      },
    }),
    async (c) => {
      const { versaoId, em, data, ...filtros } = c.req.valid("query");
      return c.json(
        await simples.classificacao(c.req.valid("param").codigo, { versaoId, em, data }, filtros),
        200,
      );
    },
  );

  app.openapi(
    createRoute({
      method: "post",
      path: "/simples-nacional/simulacoes",
      summary: "Simula CBS e IBS do Simples Nacional com as alíquotas efetivas informadas",
      description:
        "Simulação, não apuração: a alíquota efetiva (RBT12, faixa, dedução) continua no PGDAS-D e a resposta traz `pgdasD` dizendo isso.",
      request: {
        query: VersaoTabelasQuerySchema,
        body: { content: { "application/json": { schema: SimulacaoSimplesEntradaSchema } } },
      },
      responses: {
        200: {
          description: "Resultado por item, totais e memória de cálculo",
          content: { "application/json": { schema: SimulacaoSimplesSchema } },
        },
      },
    }),
    async (c) => c.json(await simples.simular(c.req.valid("json"), c.req.valid("query")), 200),
  );
};
