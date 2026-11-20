import type { Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ErroDeDominio } from "../src/erros.ts";
import { criarHarness } from "./harness/harness.ts";

class LimiteDeExemploAtingido extends ErroDeDominio {
  readonly codigo = "limite_de_exemplo_atingido";
  readonly status = 409;
  readonly titulo = "Limite de exemplo atingido";
}

describe("erros como application/problem+json", () => {
  let harness: Awaited<ReturnType<typeof criarHarness>>;

  beforeAll(async () => {
    harness = await criarHarness();
    harness.app.get("/_teste/dominio", () => {
      throw new LimiteDeExemploAtingido();
    });
    harness.app.get("/_teste/inesperado", () => {
      throw new Error("falha secreta com cnpj 00.000.000/0001-91");
    });
  });
  afterAll(() => harness.encerrar());

  it("converte exceção de domínio em problema com código estável e idRequisicao", async () => {
    const resposta = await harness.app.request("/_teste/dominio");

    expect(resposta.status).toBe(409);
    expect(resposta.headers.get("content-type")).toContain("application/problem+json");
    expect(await resposta.json()).toEqual({
      type: "urn:conferai:problema:limite_de_exemplo_atingido",
      title: "Limite de exemplo atingido",
      status: 409,
      codigo: "limite_de_exemplo_atingido",
      idRequisicao: resposta.headers.get("x-request-id"),
    });
  });

  it("devolve 500 genérico e registra o erro completo só no log", async () => {
    const resposta = await harness.app.request("/_teste/inesperado");
    const corpo = JSON.stringify(await resposta.json());

    expect(resposta.status).toBe(500);
    expect(resposta.headers.get("content-type")).toContain("application/problem+json");
    expect(corpo).toContain("erro_interno");
    expect(corpo).not.toContain("falha secreta");

    const registro = harness.logs().find((l) => l.msg === "erro inesperado");
    expect(registro.err.message).toContain("falha secreta");
    expect(registro.idRequisicao).toBe(resposta.headers.get("x-request-id"));
  });

  it("responde rota inexistente com problema 404", async () => {
    const resposta = await harness.app.request("/nao-existe");

    expect(resposta.status).toBe(404);
    expect(resposta.headers.get("content-type")).toContain("application/problem+json");
    expect(((await resposta.json()) as Problema).codigo).toBe("rota_nao_encontrada");
    expect(
      harness.logs().some((l) => l.idRequisicao === resposta.headers.get("x-request-id")),
    ).toBe(true);
  });
});
