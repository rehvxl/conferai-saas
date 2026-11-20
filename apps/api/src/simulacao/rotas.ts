import {
  ComparacaoSimulacaoSchema,
  EntradaSimulacaoSchema,
  IdSimulacaoExportacaoSchema,
  ListaSimulacoesSchema,
  ProblemaSchema,
  SimulacaoSchema,
  SimulacoesQuerySchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";
import { nomeBaseExportacao } from "./exportacao/contexto.ts";
import { gerarPdf } from "./exportacao/pdf.ts";
import { gerarCsv, gerarXlsx } from "./exportacao/planilha.ts";
import type { Simulacoes } from "./servico.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const ok = <T extends z.ZodType>(descricao: string, schema: T) => ({
  description: descricao,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const tags = ["simulacao"];
const DaEmpresa = z.object({ empresaId: z.string().min(1) });
const DaSimulacao = DaEmpresa.extend({ simulacaoId: z.string().min(1) });
const naoEncontrada = problema("A Empresa atendida ou a Simulação não existe ou é de outra Conta");
const arquivada = problema("Empresa atendida arquivada é só leitura");
const itemRecusado = problema("Entrada recusada pelo motor para um ou mais Itens");
const semClassificacao = problema("Item do catálogo sem Classificação");
const limite = problema("Limite de Simulações do Plano atingido");

export const registrarSimulacao = (app: OpenAPIHono<Ambiente>, simulacao: Simulacoes) => {
  app.use("/empresas-atendidas/*/simulacoes", exigirConta);
  app.use("/empresas-atendidas/*/simulacoes/*", exigirConta);
  app.use("/simulacoes/avulsas", exigirConta);
  app.use("/simulacoes/:simulacaoId/exportar.pdf", exigirConta);
  app.use("/simulacoes/:simulacaoId/exportar.xlsx", exigirConta);
  app.use("/simulacoes/:simulacaoId/exportar.csv", exigirConta);

  app.openapi(
    createRoute({
      method: "post",
      path: "/empresas-atendidas/{empresaId}/simulacoes",
      tags,
      summary: "Simula e grava a operação na Empresa atendida",
      security: sessaoRequerida,
      request: {
        params: DaEmpresa,
        body: { content: { "application/json": { schema: EntradaSimulacaoSchema } } },
      },
      responses: {
        201: ok("Simulação gravada", SimulacaoSchema),
        400: itemRecusado,
        401: problema("Sem sessão"),
        402: limite,
        404: naoEncontrada,
        409: arquivada,
        422: itemRecusado,
      },
    }),
    async (c) => {
      const { empresaId } = c.req.valid("param");
      return c.json(await simulacao.criar(c.get("contaId"), empresaId, c.req.valid("json")), 201);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/empresas-atendidas/{empresaId}/simulacoes",
      tags,
      summary: "Lista as Simulações gravadas da Empresa atendida",
      security: sessaoRequerida,
      request: { params: DaEmpresa, query: SimulacoesQuerySchema },
      responses: {
        200: ok("Lista paginada", ListaSimulacoesSchema),
        401: problema("Sem sessão"),
        404: naoEncontrada,
      },
    }),
    async (c) => {
      const { empresaId } = c.req.valid("param");
      return c.json(await simulacao.listar(c.get("contaId"), empresaId, c.req.valid("query")), 200);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/empresas-atendidas/{empresaId}/simulacoes/{simulacaoId}",
      tags,
      summary: "Detalhe de uma Simulação gravada",
      security: sessaoRequerida,
      request: { params: DaSimulacao },
      responses: {
        200: ok("Simulação", SimulacaoSchema),
        401: problema("Sem sessão"),
        404: naoEncontrada,
      },
    }),
    async (c) => {
      const { empresaId, simulacaoId } = c.req.valid("param");
      return c.json(await simulacao.obter(c.get("contaId"), empresaId, simulacaoId), 200);
    },
  );

  app.openapi(
    createRoute({
      method: "post",
      path: "/empresas-atendidas/{empresaId}/simulacoes/{simulacaoId}/refazer",
      tags,
      summary: "Refaz a Simulação com a Versão vigente e compara com a original",
      security: sessaoRequerida,
      request: { params: DaSimulacao },
      responses: {
        201: ok("Simulação refeita e comparação", ComparacaoSimulacaoSchema),
        401: problema("Sem sessão"),
        402: limite,
        404: naoEncontrada,
        409: arquivada,
        422: itemRecusado,
      },
    }),
    async (c) => {
      const { empresaId, simulacaoId } = c.req.valid("param");
      return c.json(await simulacao.refazer(c.get("contaId"), empresaId, simulacaoId), 201);
    },
  );

  app.openapi(
    createRoute({
      method: "post",
      path: "/simulacoes/avulsas",
      tags,
      summary: "Simulação avulsa (não grava, consome o limite do Plano)",
      security: sessaoRequerida,
      request: { body: { content: { "application/json": { schema: EntradaSimulacaoSchema } } } },
      responses: {
        200: ok("Resultado sem gravar", SimulacaoSchema),
        400: itemRecusado,
        401: problema("Sem sessão"),
        402: limite,
        409: semClassificacao,
        422: itemRecusado,
      },
    }),
    async (c) => c.json(await simulacao.avulsa(c.get("contaId"), c.req.valid("json")), 200),
  );

  app.openapi(
    createRoute({
      method: "post",
      path: "/empresas-atendidas/{empresaId}/simulacoes/da-avulsa",
      tags,
      summary:
        "Salva na Empresa atendida o resultado de uma Simulação avulsa recente, sem consumir o Plano",
      security: sessaoRequerida,
      request: {
        params: DaEmpresa,
        body: {
          content: {
            "application/json": {
              schema: z.object({ simulacaoAvulsaId: z.string().min(1).max(100) }),
            },
          },
        },
      },
      responses: {
        201: ok("Simulação gravada", SimulacaoSchema),
        401: problema("Sem sessão"),
        404: problema(
          "A Empresa atendida não existe, ou a Simulação avulsa expirou, já foi salva ou é de outra Conta",
        ),
        409: arquivada,
      },
    }),
    async (c) => {
      const { empresaId } = c.req.valid("param");
      const s = await simulacao.salvarAvulsa(
        c.get("contaId"),
        empresaId,
        c.req.valid("json").simulacaoAvulsaId,
      );
      return c.json(s, 201);
    },
  );

  const arquivo = (nome: string, tipo: string, corpo: Uint8Array | string) =>
    new Response(corpo, {
      headers: {
        "content-type": tipo,
        "content-disposition": `attachment; filename="${nome}"`,
      },
    });

  app.openapi(
    createRoute({
      method: "get",
      path: "/simulacoes/{simulacaoId}/exportar.pdf",
      tags,
      summary: "Exporta a Simulação gravada em PDF",
      security: sessaoRequerida,
      request: { params: IdSimulacaoExportacaoSchema },
      responses: {
        200: {
          description: "PDF da Simulação",
          content: { "application/pdf": { schema: z.string() } },
        },
        401: problema("Sem sessão"),
        404: naoEncontrada,
      },
    }),
    async (c) => {
      const { simulacaoId } = c.req.valid("param");
      const ctx = await simulacao.contextoExportacao(
        c.get("contaId"),
        simulacaoId,
        c.get("conta").name,
      );
      const pdf = await gerarPdf(ctx);
      return arquivo(`${nomeBaseExportacao(ctx)}.pdf`, "application/pdf", pdf);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/simulacoes/{simulacaoId}/exportar.xlsx",
      tags,
      summary: "Exporta a Simulação gravada em planilha (XLSX)",
      security: sessaoRequerida,
      request: { params: IdSimulacaoExportacaoSchema },
      responses: {
        200: {
          description: "Planilha da Simulação",
          content: {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
              schema: z.string(),
            },
          },
        },
        401: problema("Sem sessão"),
        404: naoEncontrada,
      },
    }),
    async (c) => {
      const { simulacaoId } = c.req.valid("param");
      const ctx = await simulacao.contextoExportacao(
        c.get("contaId"),
        simulacaoId,
        c.get("conta").name,
      );
      const xlsx = await gerarXlsx(ctx);
      return arquivo(
        `${nomeBaseExportacao(ctx)}.xlsx`,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        xlsx,
      );
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: "/simulacoes/{simulacaoId}/exportar.csv",
      tags,
      summary: "Exporta os Itens da Simulação gravada em CSV",
      security: sessaoRequerida,
      request: { params: IdSimulacaoExportacaoSchema },
      responses: {
        200: { description: "CSV da Simulação", content: { "text/csv": { schema: z.string() } } },
        401: problema("Sem sessão"),
        404: naoEncontrada,
      },
    }),
    async (c) => {
      const { simulacaoId } = c.req.valid("param");
      const ctx = await simulacao.contextoExportacao(
        c.get("contaId"),
        simulacaoId,
        c.get("conta").name,
      );
      const csv = gerarCsv(ctx);
      return arquivo(`${nomeBaseExportacao(ctx)}.csv`, "text/csv; charset=utf-8", csv);
    },
  );
};
