import {
  BuscaTabelasQuerySchema,
  CClassTribDetalheSchema,
  ListaCClassTribSchema,
  ListaCstSchema,
  ListaNbsSchema,
  ListaNcmSchema,
  ListaVersoesTabelasSchema,
  NbsDetalheSchema,
  NcmDetalheSchema,
  VersaoTabelasQuerySchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { createMiddleware } from "hono/factory";
import type postgres from "postgres";
import { z } from "zod";
import type { Ambiente } from "../ambiente.ts";
import {
  buscarCClassTrib,
  buscarCst,
  buscarNbs,
  buscarNcm,
  detalheCClassTrib,
  detalheNbs,
  detalheNcm,
} from "./consulta.ts";
import { listarVersoes } from "./versao.ts";

// Leitura pública por ora (#22). Quando #20 entregar sessão, trocar por exigirSessao aqui.
export const leituraPublicaTabelas = createMiddleware<Ambiente>(async (_c, next) => {
  await next();
});

const CodigoParam = z.object({
  codigo: z.string().min(1),
});

export const registrarRotasTabelas = (app: OpenAPIHono<Ambiente>, sql: postgres.Sql) => {
  app.use("/tabelas/*", leituraPublicaTabelas);

  const rotaVersoes = createRoute({
    method: "get",
    path: "/tabelas/versoes",
    summary: "Lista as Versões das tabelas",
    responses: {
      200: {
        description: "Versões disponíveis",
        content: { "application/json": { schema: ListaVersoesTabelasSchema } },
      },
    },
  });

  app.openapi(rotaVersoes, async (c) => {
    const versoes = await listarVersoes(sql);
    return c.json({ versoes }, 200);
  });

  const rotaNcm = createRoute({
    method: "get",
    path: "/tabelas/ncm",
    summary: "Busca NCM numa Versão das tabelas",
    request: { query: BuscaTabelasQuerySchema },
    responses: {
      200: {
        description: "Página de NCM",
        content: { "application/json": { schema: ListaNcmSchema } },
      },
    },
  });

  app.openapi(rotaNcm, async (c) => {
    const query = c.req.valid("query");
    const resultado = await buscarNcm(sql, query);
    return c.json(resultado, 200);
  });

  const rotaNcmDetalhe = createRoute({
    method: "get",
    path: "/tabelas/ncm/{codigo}",
    summary: "Detalhe de um NCM com classificações e fundamentação legal",
    request: {
      params: CodigoParam,
      query: VersaoTabelasQuerySchema,
    },
    responses: {
      200: {
        description: "NCM encontrado",
        content: { "application/json": { schema: NcmDetalheSchema } },
      },
    },
  });

  app.openapi(rotaNcmDetalhe, async (c) => {
    const { codigo } = c.req.valid("param");
    const { versaoId, em } = c.req.valid("query");
    const detalhe = await detalheNcm(sql, codigo, versaoId, em);
    return c.json(detalhe, 200);
  });

  const rotaNbs = createRoute({
    method: "get",
    path: "/tabelas/nbs",
    summary: "Busca NBS numa Versão das tabelas",
    request: { query: BuscaTabelasQuerySchema },
    responses: {
      200: {
        description: "Página de NBS",
        content: { "application/json": { schema: ListaNbsSchema } },
      },
    },
  });

  app.openapi(rotaNbs, async (c) => {
    const query = c.req.valid("query");
    return c.json(await buscarNbs(sql, query), 200);
  });

  const rotaNbsDetalhe = createRoute({
    method: "get",
    path: "/tabelas/nbs/{codigo}",
    summary: "Detalhe de um NBS com classificações e fundamentação legal",
    request: {
      params: CodigoParam,
      query: VersaoTabelasQuerySchema,
    },
    responses: {
      200: {
        description: "NBS encontrado",
        content: { "application/json": { schema: NbsDetalheSchema } },
      },
    },
  });

  app.openapi(rotaNbsDetalhe, async (c) => {
    const { codigo } = c.req.valid("param");
    const { versaoId, em } = c.req.valid("query");
    return c.json(await detalheNbs(sql, codigo, versaoId, em), 200);
  });

  const rotaCst = createRoute({
    method: "get",
    path: "/tabelas/cst",
    summary: "Busca CST (situação tributária) numa Versão das tabelas",
    request: { query: BuscaTabelasQuerySchema },
    responses: {
      200: {
        description: "Página de CST",
        content: { "application/json": { schema: ListaCstSchema } },
      },
    },
  });

  app.openapi(rotaCst, async (c) => {
    const query = c.req.valid("query");
    return c.json(await buscarCst(sql, query), 200);
  });

  const rotaCClassTrib = createRoute({
    method: "get",
    path: "/tabelas/c-class-trib",
    summary: "Busca cClassTrib numa Versão das tabelas",
    request: { query: BuscaTabelasQuerySchema },
    responses: {
      200: {
        description: "Página de cClassTrib",
        content: { "application/json": { schema: ListaCClassTribSchema } },
      },
    },
  });

  app.openapi(rotaCClassTrib, async (c) => {
    const query = c.req.valid("query");
    return c.json(await buscarCClassTrib(sql, query), 200);
  });

  const rotaCClassTribDetalhe = createRoute({
    method: "get",
    path: "/tabelas/c-class-trib/{codigo}",
    summary: "Detalhe de um cClassTrib com fundamentação legal e alíquotas",
    request: {
      params: CodigoParam,
      query: VersaoTabelasQuerySchema,
    },
    responses: {
      200: {
        description: "cClassTrib encontrado",
        content: { "application/json": { schema: CClassTribDetalheSchema } },
      },
    },
  });

  app.openapi(rotaCClassTribDetalhe, async (c) => {
    const { codigo } = c.req.valid("param");
    const { versaoId, em } = c.req.valid("query");
    return c.json(await detalheCClassTrib(sql, codigo, versaoId, em), 200);
  });
};
