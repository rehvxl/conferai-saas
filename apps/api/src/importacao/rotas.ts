import {
  ColunasDaImportacaoSchema,
  ImportacaoSchema,
  LIMITES_DA_IMPORTACAO,
  LinhasDaImportacaoQuerySchema,
  PreviaDaPlanilhaSchema,
  ProblemaSchema,
  ResultadoDaImportacaoSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import { bodyLimit } from "hono/body-limit";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";
import { ArquivoGrandeDemais } from "./erros.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const ok = <T extends z.ZodType>(descricao: string, schema: T) => ({
  description: descricao,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const tags = ["importacao"];
const DaEmpresa = z.object({ empresaId: z.string().min(1) });
const DaImportacao = DaEmpresa.extend({ id: z.string().min(1) });
const Arquivo = z.object({
  // O gerador de OpenAPI não conhece `z.file()`: o tipo é dito à mão.
  arquivo: z.file().openapi({
    type: "string",
    format: "binary",
    description: "Planilha CSV ou XLSX, até 2 MB e 5.000 linhas.",
  }),
});
const multipart = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "multipart/form-data": { schema } },
});
const naoEncontrada = problema("A Empresa atendida ou a importação não existe ou é de outra Conta");
const arquivada = problema("Empresa atendida arquivada é só leitura");
const arquivoRecusado = problema(
  "Arquivo grande demais (413), de formato não suportado (415) ou planilha ilegível, vazia ou com mais de 5.000 linhas (422)",
);

const rotas = {
  previa: createRoute({
    method: "post",
    path: "/empresas-atendidas/{empresaId}/importacoes/previa",
    tags,
    summary: "Lê a planilha e devolve as colunas, as primeiras linhas e uma sugestão de mapeamento",
    description:
      "Nada é gravado e o arquivo não é guardado: o passo seguinte envia o arquivo de novo.",
    security: sessaoRequerida,
    request: { params: DaEmpresa, body: multipart(Arquivo) },
    responses: {
      200: ok("Prévia da planilha", PreviaDaPlanilhaSchema),
      401: problema("Sem sessão"),
      404: naoEncontrada,
      409: arquivada,
      413: arquivoRecusado,
      415: arquivoRecusado,
      422: arquivoRecusado,
    },
  }),
  importar: createRoute({
    method: "post",
    path: "/empresas-atendidas/{empresaId}/importacoes",
    tags,
    summary: "Importa os Itens da planilha para o catálogo, com o relatório por linha",
    description:
      "Itens já no catálogo ou repetidos na planilha (mesma descrição e mesmo NCM ou NBS) são rejeitados; os Itens nascem sem Classificação.",
    security: sessaoRequerida,
    request: {
      params: DaEmpresa,
      body: multipart(Arquivo.extend(ColunasDaImportacaoSchema.shape)),
    },
    responses: {
      201: ok("Importação concluída", ImportacaoSchema),
      400: problema("Mapeamento de colunas inválido"),
      401: problema("Sem sessão"),
      404: naoEncontrada,
      409: arquivada,
      413: arquivoRecusado,
      415: arquivoRecusado,
      422: arquivoRecusado,
    },
  }),
  obter: createRoute({
    method: "get",
    path: "/empresas-atendidas/{empresaId}/importacoes/{id}",
    tags,
    summary: "Resultado da importação: resumo e linhas (aceitas ou rejeitadas, com o motivo)",
    security: sessaoRequerida,
    request: { params: DaImportacao, query: LinhasDaImportacaoQuerySchema },
    responses: {
      200: ok("Resultado", ResultadoDaImportacaoSchema),
      401: problema("Sem sessão"),
      404: naoEncontrada,
    },
  }),
  rejeitadas: createRoute({
    method: "get",
    path: "/empresas-atendidas/{empresaId}/importacoes/{id}/rejeitadas.csv",
    tags,
    summary: "CSV das linhas rejeitadas, com as colunas originais, o número da linha e o motivo",
    security: sessaoRequerida,
    request: { params: DaImportacao },
    responses: {
      200: { description: "CSV", content: { "text/csv": { schema: z.string() } } },
      401: problema("Sem sessão"),
      404: naoEncontrada,
    },
  }),
};

export const registrarImportacao = (app: OpenAPIHono<Ambiente>) => {
  app.use("/empresas-atendidas/:empresaId/importacoes", exigirConta);
  app.use("/empresas-atendidas/:empresaId/importacoes/*", exigirConta);
  // Folga para o envelope do multipart; o tamanho do arquivo em si é conferido pelo serviço.
  const limite = bodyLimit({
    maxSize: LIMITES_DA_IMPORTACAO.tamanhoMaximoBytes + 64 * 1024,
    onError: () => {
      throw new ArquivoGrandeDemais();
    },
  });
  app.use("/empresas-atendidas/:empresaId/importacoes", limite);
  app.use("/empresas-atendidas/:empresaId/importacoes/previa", limite);

  app.openapi(rotas.previa, async (c) =>
    c.json(
      await c
        .get("importacao")
        .previa(c.get("contaId"), c.req.valid("param").empresaId, c.req.valid("form").arquivo),
      200,
    ),
  );
  app.openapi(rotas.importar, async (c) => {
    const { arquivo, ...mapa } = c.req.valid("form");
    return c.json(
      await c
        .get("importacao")
        .importar(c.get("contaId"), c.req.valid("param").empresaId, arquivo, mapa),
      201,
    );
  });
  app.openapi(rotas.obter, async (c) => {
    const { empresaId, id } = c.req.valid("param");
    return c.json(
      await c.get("importacao").obter(c.get("contaId"), empresaId, id, c.req.valid("query")),
      200,
    );
  });
  app.openapi(rotas.rejeitadas, async (c) => {
    const { empresaId, id } = c.req.valid("param");
    const csv = await c.get("importacao").rejeitadasEmCsv(c.get("contaId"), empresaId, id);
    return c.body(csv, 200, {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="linhas-rejeitadas.csv"',
    });
  });
};
