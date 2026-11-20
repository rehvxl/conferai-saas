import {
  ClassificacaoSchema,
  CorrigirClassificacaoSchema,
  ProblemaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const ok = <T extends z.ZodType>(descricao: string, schema: T) => ({
  description: descricao,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const tags = ["classificacao"];
const DoItem = z.object({ empresaId: z.string().min(1), itemId: z.string().min(1) });
const naoEncontrado = problema(
  "A Empresa atendida ou o Item não existe ou é de outra Conta, ou o Item não tem Classificação",
);
const arquivada = problema(
  "Empresa atendida arquivada é só leitura, ou a transição não vale no estado atual",
);
const base = "/empresas-atendidas/{empresaId}/itens/{itemId}/classificacao";

const respostas = {
  200: ok("A Classificação depois do ato, com o histórico", ClassificacaoSchema),
  401: problema("Sem sessão"),
  404: naoEncontrado,
  409: arquivada,
};
const ato = (caminho: string, resumo: string) =>
  createRoute({
    method: "post",
    path: `${base}${caminho}`,
    tags,
    summary: resumo,
    security: sessaoRequerida,
    request: { params: DoItem },
    responses: respostas,
  });

const rotas = {
  obter: createRoute({
    method: "get",
    path: base,
    tags,
    summary: "Classificação atual do Item, com base legal, Versão das tabelas e histórico",
    security: sessaoRequerida,
    request: { params: DoItem },
    responses: {
      200: ok("Classificação", ClassificacaoSchema),
      401: problema("Sem sessão"),
      404: naoEncontrado,
    },
  }),
  pedir: createRoute({
    method: "post",
    path: base,
    tags,
    summary:
      "Pede a Classificação do Item: regra da tabela ou sugestão por IA quando não há resposta única",
    security: sessaoRequerida,
    request: { params: DoItem },
    responses: {
      201: ok("Classificação sugerida", ClassificacaoSchema),
      401: problema("Sem sessão"),
      402: problema("Limite de Classificações do Plano ou orçamento mensal de IA atingido"),
      404: naoEncontrado,
      409: problema("Item sem código, já classificado ou Empresa arquivada"),
      422: problema("A sugestão por IA escolheu cClassTrib inexistente na Versão"),
    },
  }),
  confirmar: ato(
    "/confirmar",
    "Confirma a Classificação sugerida (Conta e data ficam registradas)",
  ),
  reabrir: ato("/reabrir", "Reabre a Classificação confirmada: volta a sugerida"),
  corrigir: createRoute({
    method: "post",
    path: `${base}/corrigir`,
    tags,
    summary: "Corrige a sugerida antes de confirmar",
    security: sessaoRequerida,
    request: {
      params: DoItem,
      body: {
        required: true,
        content: { "application/json": { schema: CorrigirClassificacaoSchema } },
      },
    },
    responses: {
      ...respostas,
      400: problema("cClassTrib inválido"),
      422: problema("cClassTrib inexistente na Versão"),
    },
  }),
  revisar: ato(
    "/revisar",
    "Mantém a Classificação confirmada, com a revisão registrada na Versão vigente",
  ),
};

export const registrarClassificacao = (app: OpenAPIHono<Ambiente>) => {
  app.use("/empresas-atendidas/:empresaId/itens/:itemId/classificacao", exigirConta);
  app.use("/empresas-atendidas/:empresaId/itens/:itemId/classificacao/*", exigirConta);

  app.openapi(rotas.obter, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    return c.json(await c.get("classificacao").obter(c.get("contaId"), empresaId, itemId), 200);
  });
  app.openapi(rotas.pedir, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    return c.json(await c.get("classificacao").pedir(c.get("contaId"), empresaId, itemId), 201);
  });
  app.openapi(rotas.confirmar, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    return c.json(await c.get("classificacao").confirmar(c.get("contaId"), empresaId, itemId), 200);
  });
  app.openapi(rotas.reabrir, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    return c.json(await c.get("classificacao").reabrir(c.get("contaId"), empresaId, itemId), 200);
  });
  app.openapi(rotas.corrigir, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    const { cClassTrib } = c.req.valid("json");
    return c.json(
      await c.get("classificacao").corrigir(c.get("contaId"), empresaId, itemId, cClassTrib),
      200,
    );
  });
  app.openapi(rotas.revisar, async (c) => {
    const { empresaId, itemId } = c.req.valid("param");
    return c.json(await c.get("classificacao").revisar(c.get("contaId"), empresaId, itemId), 200);
  });
};
