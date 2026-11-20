import {
  ExclusaoContaSchema,
  ExportacaoContaSchema,
  IdExportacaoContaSchema,
  ProblemaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { NaoAutenticado } from "../contas/erros.ts";
import { exigirConta } from "../contas/sessao.ts";
import type { Lgpd } from "./servico.ts";

const anexarSessaoDetalhe = createMiddleware<Ambiente>(async (c, next) => {
  const sessao = await c.get("contas").auth.api.getSession({ headers: c.req.raw.headers });
  const atualizadaEm = sessao?.session?.updatedAt;
  if (!atualizadaEm) throw new NaoAutenticado();
  c.set("sessaoDetalhe", { atualizadaEm: new Date(atualizadaEm) });
  await next();
});

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = (schema: typeof ExclusaoContaSchema) => ({
  required: true as const,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];

const rotas = {
  iniciarExportacao: createRoute({
    method: "post",
    path: "/contas/eu/exportacao",
    tags: ["contas"],
    summary: "Solicita a exportação dos dados da Conta (ZIP assíncrono, válido por 24 h)",
    security: sessaoRequerida,
    responses: {
      202: {
        description: "Exportação enfileirada",
        content: { "application/json": { schema: ExportacaoContaSchema } },
      },
      401: problema("Sem sessão"),
      403: problema("Termos não aceitos"),
    },
  }),
  obterExportacao: createRoute({
    method: "get",
    path: "/contas/eu/exportacao/{exportacaoId}",
    tags: ["contas"],
    summary: "Consulta o estado da exportação",
    security: sessaoRequerida,
    request: { params: IdExportacaoContaSchema },
    responses: {
      200: {
        description: "Estado da exportação",
        content: { "application/json": { schema: ExportacaoContaSchema } },
      },
      404: problema("Exportação não encontrada ou expirada"),
      401: problema("Sem sessão"),
    },
  }),
  baixarExportacao: createRoute({
    method: "get",
    path: "/contas/eu/exportacao/{exportacaoId}/arquivo",
    tags: ["contas"],
    summary: "Baixa o ZIP da exportação",
    security: sessaoRequerida,
    request: { params: IdExportacaoContaSchema },
    responses: {
      200: {
        description: "Arquivo ZIP",
        content: { "application/zip": { schema: { type: "string", format: "binary" } } },
      },
      404: problema("Exportação não encontrada ou expirada"),
      409: problema("Exportação ainda não está pronta"),
      401: problema("Sem sessão"),
    },
  }),
  excluirConta: createRoute({
    method: "post",
    path: "/contas/eu/exclusao",
    tags: ["contas"],
    summary: "Exclui a Conta e todos os dados (cancela Assinatura no Stripe antes)",
    security: sessaoRequerida,
    request: { body: json(ExclusaoContaSchema) },
    responses: {
      204: { description: "Conta excluída" },
      400: problema("Confirmação ou credencial inválida"),
      401: problema("Sem sessão"),
      502: problema("Falha ao cancelar Assinatura no Stripe"),
    },
  }),
};

export const registrarLgpd = (app: OpenAPIHono<Ambiente>, lgpd: Lgpd) => {
  app.use("/contas/eu/exportacao", exigirConta);
  app.use("/contas/eu/exportacao/*", exigirConta);
  app.use("/contas/eu/exclusao", exigirConta, anexarSessaoDetalhe);

  app.openapi(rotas.iniciarExportacao, async (c) => {
    return c.json(await lgpd.iniciarExportacao(c.get("contaId")), 202);
  });

  app.openapi(rotas.obterExportacao, async (c) => {
    const { exportacaoId } = c.req.valid("param");
    return c.json(await lgpd.obterExportacao(c.get("contaId"), exportacaoId), 200);
  });

  app.openapi(rotas.baixarExportacao, async (c) => {
    const { exportacaoId } = c.req.valid("param");
    const zip = await lgpd.baixarExportacao(c.get("contaId"), exportacaoId);
    return new Response(zip, {
      status: 200,
      headers: {
        "content-type": "application/zip",
        "content-disposition": `attachment; filename="conferai-exportacao-${exportacaoId}.zip"`,
      },
    });
  });

  app.openapi(rotas.excluirConta, async (c) => {
    const sessao = c.get("sessaoDetalhe");
    await lgpd.excluirConta(
      c.get("contaId"),
      { id: c.get("conta").id, email: c.get("conta").email, name: c.get("conta").name },
      await c.get("contas").entradasDe(c.get("contaId")),
      c.req.valid("json"),
      sessao.atualizadaEm,
    );
    return c.body(null, 204);
  });
};
