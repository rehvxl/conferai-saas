import {
  CadastrarItemSchema,
  ContagensDaContaSchema,
  EditarItemSchema,
  ItemSchema,
  ItensQuerySchema,
  ListaDeItensSchema,
  ProblemaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});
const ok = <T extends z.ZodType>(descricao: string, schema: T) => ({
  description: descricao,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const tags = ["catalogo"];
const DaEmpresa = z.object({ empresaId: z.string().min(1) });
const DoItem = DaEmpresa.extend({ id: z.string().min(1) });
const naoEncontrado = problema("A Empresa atendida ou o Item não existe ou é de outra Conta");
const arquivada = problema("Empresa atendida arquivada é só leitura");

const rotas = {
  contagens: createRoute({
    method: "get",
    path: "/itens/contagens",
    tags,
    summary: "Contagem de Itens por estado da Classificação, por Empresa atendida da Conta",
    security: sessaoRequerida,
    responses: { 200: ok("Contagens", ContagensDaContaSchema), 401: problema("Sem sessão") },
  }),
  listar: createRoute({
    method: "get",
    path: "/empresas-atendidas/{empresaId}/itens",
    tags,
    summary: "Lista, busca e filtra por estado os Itens da Empresa atendida",
    security: sessaoRequerida,
    request: { params: DaEmpresa, query: ItensQuerySchema },
    responses: {
      200: ok("Página de Itens, com a contagem por estado", ListaDeItensSchema),
      401: problema("Sem sessão"),
      404: naoEncontrado,
    },
  }),
  cadastrar: createRoute({
    method: "post",
    path: "/empresas-atendidas/{empresaId}/itens",
    tags,
    summary: "Cadastra um Item (NCM ou NBS opcional)",
    security: sessaoRequerida,
    request: { params: DaEmpresa, body: json(CadastrarItemSchema) },
    responses: {
      201: ok("Item cadastrado", ItemSchema),
      400: problema("Dados inválidos"),
      401: problema("Sem sessão"),
      404: naoEncontrado,
      409: arquivada,
    },
  }),
  obter: createRoute({
    method: "get",
    path: "/empresas-atendidas/{empresaId}/itens/{id}",
    tags,
    summary: "Item da Empresa atendida",
    security: sessaoRequerida,
    request: { params: DoItem },
    responses: {
      200: ok("Item", ItemSchema),
      401: problema("Sem sessão"),
      404: naoEncontrado,
    },
  }),
  editar: createRoute({
    method: "patch",
    path: "/empresas-atendidas/{empresaId}/itens/{id}",
    tags,
    summary: "Edita descrição, tipo, NCM ou NBS e unidade do Item",
    security: sessaoRequerida,
    request: { params: DoItem, body: json(EditarItemSchema) },
    responses: {
      200: ok("Item atualizado", ItemSchema),
      400: problema("Dados inválidos"),
      401: problema("Sem sessão"),
      404: naoEncontrado,
      409: arquivada,
    },
  }),
  excluir: createRoute({
    method: "delete",
    path: "/empresas-atendidas/{empresaId}/itens/{id}",
    tags,
    summary: "Exclui o Item",
    security: sessaoRequerida,
    request: { params: DoItem },
    responses: {
      204: { description: "Item excluído" },
      401: problema("Sem sessão"),
      404: naoEncontrado,
      409: arquivada,
    },
  }),
};

export const registrarCatalogo = (app: OpenAPIHono<Ambiente>) => {
  app.use("/itens/*", exigirConta);
  app.use("/empresas-atendidas/:empresaId/itens", exigirConta);
  app.use("/empresas-atendidas/:empresaId/itens/*", exigirConta);

  app.openapi(rotas.contagens, async (c) =>
    c.json(await c.get("catalogo").contagensDaConta(c.get("contaId")), 200),
  );
  app.openapi(rotas.listar, async (c) =>
    c.json(
      await c
        .get("catalogo")
        .listar(c.get("contaId"), c.req.valid("param").empresaId, c.req.valid("query")),
      200,
    ),
  );
  app.openapi(rotas.cadastrar, async (c) =>
    c.json(
      await c
        .get("catalogo")
        .cadastrar(c.get("contaId"), c.req.valid("param").empresaId, c.req.valid("json")),
      201,
    ),
  );
  app.openapi(rotas.obter, async (c) => {
    const { empresaId, id } = c.req.valid("param");
    return c.json(await c.get("catalogo").obter(c.get("contaId"), empresaId, id), 200);
  });
  app.openapi(rotas.editar, async (c) => {
    const { empresaId, id } = c.req.valid("param");
    return c.json(
      await c.get("catalogo").editar(c.get("contaId"), empresaId, id, c.req.valid("json")),
      200,
    );
  });
  app.openapi(rotas.excluir, async (c) => {
    const { empresaId, id } = c.req.valid("param");
    await c.get("catalogo").excluir(c.get("contaId"), empresaId, id);
    return c.body(null, 204);
  });
};
