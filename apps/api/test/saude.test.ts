import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarApp } from "../src/app.ts";
import { criarLogger } from "../src/logs.ts";
import { criarModeloSimulado } from "../src/sugestao-ia/simulado.ts";
import { criarHarness } from "./harness/harness.ts";

describe("GET /saude", () => {
  let harness: Awaited<ReturnType<typeof criarHarness>>;

  beforeAll(async () => {
    harness = await criarHarness();
  });
  afterAll(() => harness.encerrar());

  it("responde 200 confirmando a conexão com o Postgres", async () => {
    const resposta = await harness.app.request("/saude");

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ status: "ok", banco: "ok" });
  });

  it("responde 503 quando o Postgres não está acessível", async () => {
    const semBanco = postgres("postgres://conferai:conferai@127.0.0.1:1/conferai");
    const app = criarApp({
      sql: semBanco,
      log: criarLogger("silent"),
      portas: {
        email: { enviar: async () => {} },
        cnpj: { consultar: async () => null },
        modeloIA: criarModeloSimulado(),
      },
      contas: {
        segredo: "s".repeat(32),
        urlApi: "http://api.teste",
        urlWeb: "http://web.teste",
        administradores: [],
        termosUsoVersao: "1",
        politicaPrivacidadeVersao: "1",
        proxyConfiavel: false,
      },
    });

    const resposta = await app.request("/saude");

    expect(resposta.status).toBe(503);
    await semBanco.end();
  });
});
