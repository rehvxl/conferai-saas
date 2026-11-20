import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarApp } from "../src/app.ts";

describe("GET /saude", () => {
  let container: StartedPostgreSqlContainer;
  let sql: postgres.Sql;

  beforeAll(async () => {
    container = await new PostgreSqlContainer("postgres:17").start();
    sql = postgres(container.getConnectionUri());
  });

  afterAll(async () => {
    await sql.end();
    await container.stop();
  });

  it("responde 200 confirmando a conexão com o Postgres", async () => {
    const resposta = await criarApp(sql).request("/saude");

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ status: "ok", banco: "ok" });
  });

  it("responde 503 quando o Postgres não está acessível", async () => {
    const semBanco = postgres("postgres://conferai:conferai@127.0.0.1:1/conferai");

    const resposta = await criarApp(semBanco).request("/saude");

    expect(resposta.status).toBe(503);
    await semBanco.end();
  });
});
