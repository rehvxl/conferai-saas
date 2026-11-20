import {
  ConcederPlanoSchema,
  ContaDoAdminSchema,
  ContasDoAdminQuerySchema,
  HistoricoDeConcessoesSchema,
  ListaDeContasDoAdminSchema,
  PlanoDaContaSchema,
  ProblemaSchema,
  RevogarPlanoSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirAdministrador, exigirConta } from "../contas/index.ts";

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

const rotas = {
  meuPlano: createRoute({
    method: "get",
    path: "/contas/eu/plano",
    tags: ["planos"],
    summary: "Plano da Conta da sessão e o consumo do mês, com a situação de cada limite",
    security: sessaoRequerida,
    responses: {
      200: {
        description: "Plano e uso",
        content: { "application/json": { schema: PlanoDaContaSchema } },
      },
      401: problema("Sem sessão"),
    },
  }),
  contasDoAdmin: createRoute({
    method: "get",
    path: "/admin/contas",
    tags: ["admin"],
    summary: "Lista as Contas com Plano e origem do Plano (só o dono do produto)",
    security: sessaoRequerida,
    request: { query: ContasDoAdminQuerySchema },
    responses: {
      200: {
        description: "Página de Contas",
        content: { "application/json": { schema: ListaDeContasDoAdminSchema } },
      },
      401: problema("Sem sessão"),
      404: problema("Quem não é o dono do produto recebe não encontrado"),
    },
  }),
  conceder: createRoute({
    method: "post",
    path: "/admin/contas/{contaId}/plano",
    tags: ["admin"],
    summary:
      "Concede um Plano como Conta de teste, sem Assinatura, com motivo e data de fim opcional",
    security: sessaoRequerida,
    request: { params: ContaIdParam, body: json(ConcederPlanoSchema) },
    responses: {
      201: {
        description: "Conta de teste concedida",
        content: { "application/json": { schema: ContaDoAdminSchema } },
      },
      400: problema("Dados inválidos ou data de fim no passado"),
      401: problema("Sem sessão"),
      404: problema("Conta inexistente ou quem chama não é o dono do produto"),
      409: problema("A Conta já é uma Conta de teste"),
    },
  }),
  revogar: createRoute({
    method: "post",
    path: "/admin/contas/{contaId}/plano/revogar",
    tags: ["admin"],
    summary: "Revoga a Conta de teste: a Conta volta ao Plano Gratuito",
    security: sessaoRequerida,
    request: { params: ContaIdParam, body: json(RevogarPlanoSchema) },
    responses: {
      200: {
        description: "Conta de teste revogada",
        content: { "application/json": { schema: ContaDoAdminSchema } },
      },
      400: problema("Dados inválidos"),
      401: problema("Sem sessão"),
      404: problema("Conta inexistente ou quem chama não é o dono do produto"),
      409: problema("A Conta não é uma Conta de teste"),
    },
  }),
  historico: createRoute({
    method: "get",
    path: "/admin/concessoes",
    tags: ["admin"],
    summary: "Histórico de concessões e revogações (quem, quando, motivo)",
    security: sessaoRequerida,
    responses: {
      200: {
        description: "Eventos mais recentes primeiro",
        content: { "application/json": { schema: HistoricoDeConcessoesSchema } },
      },
      401: problema("Sem sessão"),
      404: problema("Quem não é o dono do produto recebe não encontrado"),
    },
  }),
};

export const registrarPlanos = (app: OpenAPIHono<Ambiente>) => {
  app.use("/contas/eu/plano", exigirConta);
  // O `contaId` de /admin vem da URL de propósito: o dono age sobre a Conta alheia; quem não é o dono
  // nunca passa de `exigirAdministrador`.
  app.use("/admin/*", exigirConta, exigirAdministrador);

  app.openapi(rotas.meuPlano, async (c) =>
    c.json(await c.get("planos").planoEUso(c.get("contaId")), 200),
  );

  app.openapi(rotas.contasDoAdmin, async (c) =>
    c.json(await c.get("planos").listarContasDoAdmin(c.req.valid("query")), 200),
  );

  app.openapi(rotas.conceder, async (c) => {
    const { contaId } = c.req.valid("param");
    const conta = await c.get("planos").conceder(c.get("contaId"), contaId, c.req.valid("json"));
    return c.json(conta, 201);
  });

  app.openapi(rotas.revogar, async (c) => {
    const { contaId } = c.req.valid("param");
    const conta = await c
      .get("planos")
      .revogar(c.get("contaId"), contaId, c.req.valid("json").motivo);
    return c.json(conta, 200);
  });

  app.openapi(rotas.historico, async (c) =>
    c.json({ eventos: await c.get("planos").historicoDeConcessoes() }, 200),
  );
};
