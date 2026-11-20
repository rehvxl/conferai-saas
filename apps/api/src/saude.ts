import { SaudeSchema } from "@conferai/contratos";
import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import type postgres from "postgres";
import type { Ambiente } from "./ambiente.ts";

const rota = createRoute({
  method: "get",
  path: "/saude",
  summary: "Confirma que a API e o banco respondem",
  responses: {
    200: {
      description: "API e banco ok",
      content: { "application/json": { schema: SaudeSchema } },
    },
    503: {
      description: "Banco indisponível",
      content: { "application/json": { schema: SaudeSchema } },
    },
  },
});

export const registrarSaude = (app: OpenAPIHono<Ambiente>, sql: postgres.Sql) =>
  app.openapi(rota, async (c) => {
    try {
      await sql`select 1`;
      return c.json({ status: "ok", banco: "ok" } as const, 200);
    } catch (erro) {
      c.get("log").error({ err: erro }, "falha ao consultar o banco em /saude");
      return c.json({ status: "erro", banco: "indisponivel" } as const, 503);
    }
  });
