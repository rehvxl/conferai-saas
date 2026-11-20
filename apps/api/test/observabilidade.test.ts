import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarHarness } from "./harness/harness.ts";

describe("logs e OpenAPI", () => {
  let harness: Awaited<ReturnType<typeof criarHarness>>;

  beforeAll(async () => {
    harness = await criarHarness();
  });
  afterAll(() => harness.encerrar());

  it("propaga o id da requisição no cabeçalho e no log, sem a URL nem a query", async () => {
    const resposta = await harness.app.request("/saude?cnpj=12345678000190");
    const id = resposta.headers.get("x-request-id");

    const registro = harness.logs().find((l) => l.idRequisicao === id);
    expect(id).toBeTruthy();
    expect(registro).toMatchObject({ metodo: "GET", rota: "/saude", status: 200 });
    expect(JSON.stringify(harness.logs())).not.toContain("12345678000190");
  });

  it("serve o OpenAPI com a rota declarada por contrato", async () => {
    const resposta = await harness.app.request("/openapi.json");
    const doc = (await resposta.json()) as {
      openapi: string;
      paths: Record<string, { get: { responses: Record<string, unknown> } }>;
    };

    expect(resposta.status).toBe(200);
    expect(doc.openapi).toBe("3.1.0");
    expect(doc.paths["/saude"]?.get.responses["200"]).toBeDefined();
  });
});
