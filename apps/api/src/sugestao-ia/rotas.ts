import {
  ProblemaSchema,
  SugerirClassificacaoEntradaSchema,
  SugestaoClassificacaoSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, type z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";
import { EmpresaAtendidaNaoEncontrada } from "../empresas-atendidas/erros.ts";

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
const tags = ["sugestaoIa"];

const rota = createRoute({
  method: "post",
  path: "/sugestoes-ia/classificacao",
  tags,
  summary: "Sugere Classificação tributária de um Item com IA (rota interna)",
  security: sessaoRequerida,
  request: { body: json(SugerirClassificacaoEntradaSchema) },
  responses: {
    200: ok("Sugestão gerada", SugestaoClassificacaoSchema),
    401: problema("Sem sessão"),
    402: problema("Orçamento mensal de IA atingido"),
    404: problema("Empresa atendida ou Versão das tabelas não encontrada"),
  },
});

export const registrarSugestaoIa = (
  app: OpenAPIHono<Ambiente>,
  registrarAdmin?: (app: OpenAPIHono<Ambiente>) => void,
) => {
  app.use("/sugestoes-ia/*", exigirConta);
  app.openapi(rota, async (c) => {
    const entrada = c.req.valid("json");
    try {
      await c.get("empresasAtendidas").obter(c.get("contaId"), entrada.empresaAtendidaId);
    } catch {
      throw new EmpresaAtendidaNaoEncontrada();
    }
    const sugestao = await c.get("sugestaoIa").sugerirClassificacao({
      contaId: c.get("contaId"),
      empresaAtendidaId: entrada.empresaAtendidaId,
      item: entrada.item,
      versaoTabelasId: entrada.versaoTabelasId,
    });
    return c.json(sugestao, 200);
  });
  registrarAdmin?.(app);
};
