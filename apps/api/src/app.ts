import { Hono } from "hono";
import type postgres from "postgres";

export const criarApp = (sql: postgres.Sql) => {
  const app = new Hono();

  app.get("/saude", async (c) => {
    try {
      await sql`select 1`;
      return c.json({ status: "ok", banco: "ok" });
    } catch (erro) {
      console.error("falha ao consultar o banco em /saude", erro);
      return c.json({ status: "erro", banco: "indisponivel" }, 503);
    }
  });

  return app;
};
