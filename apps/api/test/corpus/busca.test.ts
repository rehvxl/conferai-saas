import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buscarTrechosLegais } from "../../src/corpus/busca.ts";
import { criarBancoCorpus } from "./harness/banco.ts";

describe("busca no corpus legal", () => {
  let banco: Awaited<ReturnType<typeof criarBancoCorpus>>;

  beforeAll(async () => {
    banco = await criarBancoCorpus();
  });

  afterAll(async () => {
    await banco.encerrar();
  });

  it("encontra o art. 2º da LC 214 pelo princípio da neutralidade", async () => {
    const hits = await buscarTrechosLegais(banco.sql, {
      consulta: "neutralidade distorcer decisões consumo organização econômica",
      limite: 15,
    });
    expect(hits.length).toBeGreaterThan(0);
    const art2 = hits.find((h) => h.referencia.artigo === 2);
    expect(art2).toBeDefined();
    if (!art2) return;
    expect(art2.norma).toBe("LC 214/2025");
    expect(art2.texto.toLowerCase()).toContain("neutralidade");
  });

  it("encontra redistribuição em compra governamental (art. 473)", async () => {
    const hits = await buscarTrechosLegais(banco.sql, {
      consulta: "administração pública ente federativo contratante alíquotas",
      limite: 20,
    });
    const art473 = hits.find((h) => h.referencia.artigo === 473);
    expect(art473).toBeDefined();
    expect(art473?.referenciaRotulo).toContain("art. 473");
  });

  it("localiza trecho pela menção a cClassTrib na nota técnica da NF-e", async () => {
    const hits = await buscarTrechosLegais(banco.sql, {
      consulta: "cClassTrib classificação tributária NF-e",
      limite: 10,
    });
    const comCodigo = hits.find((h) => h.codigos.some((c) => c.startsWith("cClassTrib:")));
    const comTexto = hits.find((h) => h.texto.toLowerCase().includes("cclasstrib"));
    expect(comCodigo ?? comTexto).toBeDefined();
  });
});
