import {
  AvisoSchema,
  AvisosQuerySchema,
  ContagemDeAvisosNaoLidosSchema,
  ItensAfetadosPeloAvisoSchema,
  ListaDeAvisosSchema,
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
const IdParam = z.object({ id: z.string().min(1) });

const rotas = {
  listar: createRoute({
    method: "get",
    path: "/avisos",
    tags: ["avisos"],
    summary: "Lista os avisos da Conta (filtro por lidos e tipo, paginado)",
    security: sessaoRequerida,
    request: { query: AvisosQuerySchema },
    responses: {
      200: ok("Página de avisos", ListaDeAvisosSchema),
      401: problema("Sem sessão"),
    },
  }),
  contarNaoLidos: createRoute({
    method: "get",
    path: "/avisos/nao-lidos/contagem",
    tags: ["avisos"],
    summary: "Conta avisos não lidos da Conta",
    security: sessaoRequerida,
    responses: {
      200: ok("Total de não lidos", ContagemDeAvisosNaoLidosSchema),
      401: problema("Sem sessão"),
    },
  }),
  marcarLido: createRoute({
    method: "post",
    path: "/avisos/{id}/marcar-lido",
    tags: ["avisos"],
    summary: "Marca um aviso como lido",
    security: sessaoRequerida,
    request: { params: IdParam },
    responses: {
      200: ok("Aviso atualizado", AvisoSchema),
      401: problema("Sem sessão"),
      404: problema("Aviso não encontrado"),
    },
  }),
  marcarTodosLidos: createRoute({
    method: "post",
    path: "/avisos/marcar-todos-lidos",
    tags: ["avisos"],
    summary: "Marca todos os avisos da Conta como lidos",
    security: sessaoRequerida,
    responses: {
      200: ok("Ok", z.object({ ok: z.literal(true) })),
      401: problema("Sem sessão"),
    },
  }),
  itensAfetados: createRoute({
    method: "get",
    path: "/avisos/{id}/itens-afetados",
    tags: ["avisos"],
    summary:
      "Itens confirmados afetados por nova Versão (ações Reabrir e Manter confirmada, revisada na Versão X no módulo classificacao)",
    security: sessaoRequerida,
    request: { params: IdParam },
    responses: {
      200: ok("Itens afetados", ItensAfetadosPeloAvisoSchema),
      401: problema("Sem sessão"),
      404: problema("Aviso não encontrado"),
    },
  }),
};

export const registrarAvisos = (app: OpenAPIHono<Ambiente>) => {
  app.use("/avisos", exigirConta);
  app.use("/avisos/*", exigirConta);

  app.openapi(rotas.listar, async (c) =>
    c.json(await c.get("avisos").listar(c.get("contaId"), c.req.valid("query")), 200),
  );
  app.openapi(rotas.contarNaoLidos, async (c) =>
    c.json(await c.get("avisos").contarNaoLidos(c.get("contaId")), 200),
  );
  app.openapi(rotas.marcarLido, async (c) =>
    c.json(await c.get("avisos").marcarLido(c.get("contaId"), c.req.valid("param").id), 200),
  );
  app.openapi(rotas.marcarTodosLidos, async (c) =>
    c.json(await c.get("avisos").marcarTodosLidos(c.get("contaId")), 200),
  );
  app.openapi(rotas.itensAfetados, async (c) =>
    c.json(await c.get("avisos").itensAfetados(c.get("contaId"), c.req.valid("param").id), 200),
  );
};
