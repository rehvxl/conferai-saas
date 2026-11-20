import {
  BuscaTabelasQuerySchema,
  CClassTribDetalheSchema,
  DiferencasEntreVersoesSchema,
  DiferencasQuerySchema,
  EstadoDaSincronizacaoSchema,
  HistoricoDoCodigoSchema,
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
import { diferencasEntre, historicoDoCodigo, type TabelaComparada } from "./diff.ts";
import { estadoDaSincronizacao } from "./estado-sincronizacao.ts";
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

  const rotaSincronizacao = createRoute({
    method: "get",
    path: "/tabelas/sincronizacao",
    summary: "Estado da sincronização das Versões das tabelas",
    responses: {
      200: {
        description:
          "Última sincronização bem-sucedida, falha pendente e se as tabelas podem estar desatualizadas",
        content: { "application/json": { schema: EstadoDaSincronizacaoSchema } },
      },
    },
  });

  app.openapi(rotaSincronizacao, async (c) => c.json(await estadoDaSincronizacao(sql), 200));

  const rotaDiferencas = createRoute({
    method: "get",
    path: "/tabelas/diferencas",
    summary: "Diferenças entre duas Versões das tabelas",
    request: { query: DiferencasQuerySchema },
    responses: {
      200: {
        description: "Códigos acrescentados, removidos e alterados, por tabela",
        content: { "application/json": { schema: DiferencasEntreVersoesSchema } },
      },
    },
  });

  app.openapi(rotaDiferencas, async (c) => {
    const { de, para } = c.req.valid("query");
    return c.json(await diferencasEntre(sql, de, para), 200);
  });

  const historico = (tabela: TabelaComparada, caminho: string, nome: string) => {
    const rota = createRoute({
      method: "get",
      path: `/tabelas/${caminho}/{codigo}/historico`,
      summary: `Versões das tabelas em que um ${nome} muda`,
      request: { params: CodigoParam },
      responses: {
        200: {
          description: "Mudanças do código, da mais nova para a mais antiga",
          content: { "application/json": { schema: HistoricoDoCodigoSchema } },
        },
      },
    });
    app.openapi(rota, async (c) =>
      c.json(await historicoDoCodigo(sql, tabela, c.req.valid("param").codigo), 200),
    );
  };
  historico("ncm", "ncm", "NCM");
  historico("nbs", "nbs", "NBS");
  historico("cclasstrib", "c-class-trib", "cClassTrib");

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
