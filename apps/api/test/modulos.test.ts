import { createRoute, z } from "@hono/zod-openapi";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarConfig } from "../src/config.ts";
import { processarProximoJob } from "../src/fila/executar.ts";
import { enfileirar } from "../src/fila/fila.ts";
import { criarLogger } from "../src/logs.ts";
import { definirModulo } from "../src/modulo.ts";
import { modulos } from "../src/modulos.ts";
import { criarHarness, type Harness } from "./harness/harness.ts";

// Módulo de exemplo: um objeto com variável de ambiente, serviço, rota e job. Para entrar na API basta o
// diretório do módulo e uma linha em `src/modulos.ts`; aqui a "linha" é o `[...modulos, exemplo]`.
const executados: string[] = [];
const exemplo = definirModulo({
  nome: "exemplo",
  ambiente: z.object({ EXEMPLO_SAUDACAO: z.string().default("olá") }),
  criar: () => ({ saudar: () => "olá" }),
  rotas: (app, { servicos }) =>
    app.openapi(
      createRoute({
        method: "get",
        path: "/exemplo",
        responses: {
          200: {
            description: "Saudação do módulo de exemplo",
            content: { "application/json": { schema: z.object({ saudacao: z.string() }) } },
          },
        },
      }),
      (c) =>
        c.json(
          { saudacao: (servicos as unknown as { exemplo: { saudar(): string } }).exemplo.saudar() },
          200,
        ),
    ),
  worker: {
    jobs: {
      exemplo: async () => {
        executados.push("exemplo");
      },
    },
  },
});
const lista = [...modulos, exemplo];

describe("registro de módulos da API", () => {
  it("lista os módulos em ordem alfabética, sem nome repetido", () => {
    const nomes = modulos.map((m) => m.nome);
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b)));
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it("cada tipo de job pertence a um só módulo", () => {
    const tipos = modulos.flatMap((m) => Object.keys(m.worker?.jobs ?? {}));
    expect(new Set(tipos).size).toBe(tipos.length);
  });

  describe("módulo novo, só com o descritor e a linha na lista", () => {
    let h: Harness;
    beforeAll(async () => {
      h = await criarHarness({}, {}, lista);
    });
    afterAll(() => h.encerrar());

    it("lê a configuração do módulo no ambiente", () => {
      const base = { DATABASE_URL: "postgres://x", BETTER_AUTH_SECRET: "x".repeat(32) };
      expect(carregarConfig({ ...base, EXEMPLO_SAUDACAO: "oi" }, lista)).toMatchObject({
        EXEMPLO_SAUDACAO: "oi",
      });
      expect(carregarConfig(base, lista)).toMatchObject({ EXEMPLO_SAUDACAO: "olá" });
    });

    it("serve a rota do módulo sem tirar as dos outros", async () => {
      const resposta = await h.requisitar("/exemplo");
      expect(resposta.status).toBe(200);
      expect(await resposta.json()).toEqual({ saudacao: "olá" });
      expect((await h.requisitar("/saude")).status).toBe(200);
      expect((await h.requisitar("/tabelas/versoes")).status).toBe(200);
    });

    it("executa o job do módulo no worker", async () => {
      await enfileirar(h.sql, { tipo: "exemplo", payload: {} });
      const processou = await processarProximoJob(
        h.sql,
        criarLogger("silent"),
        { email: { enviar: async () => {} } },
        "teste",
        lista,
      );
      expect(processou).toBe(true);
      expect(executados).toEqual(["exemplo"]);
    });
  });
});
