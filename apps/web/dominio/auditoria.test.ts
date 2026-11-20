import { describe, expect, it } from "vitest";
import { itensDesconhecidos, resumir, versaoNaData } from "./auditoria";
import { auditorias, documentosDaAuditoria, versoes } from "./fixtures";
import { listarAuditorias, listarDocumentos, obterAuditoria } from "./fonte";

const todos = auditorias.flatMap((a) => documentosDaAuditoria(a.id));

describe("Versão pela data do documento (Q6)", () => {
  it("usa a Versão vigente na data, inclusive no dia da publicação", () => {
    expect(versaoNaData(versoes, "2026-11-02")?.id).toBe("T-0042");
    expect(versaoNaData(versoes, "2026-11-03")?.id).toBe("T-0043");
  });

  it("antes da primeira Versão guardada não há Versão", () => {
    expect(versaoNaData(versoes, "2026-08-03")).toBeNull();
  });
});

describe("dados ilustrativos da Auditoria", () => {
  it("a situação do documento é coerente com o que ele contém", () => {
    for (const d of todos) {
      if (d.situacao === "conforme") expect(d.divergencias, d.id).toEqual([]);
      if (d.situacao === "divergente") expect(d.divergencias.length, d.id).toBeGreaterThan(0);
      if (d.situacao === "nao-conferido") {
        expect(d.motivo, d.id).toBeDefined();
        expect(d.divergencias, d.id).toEqual([]);
      }
      // Sem Versão guardada na data, nunca "sem divergência": o documento não foi conferido.
      if (!d.versao && d.situacao !== "falhou") expect(d.situacao, d.id).toBe("nao-conferido");
      expect(d.versao?.id ?? null, d.id).toBe(versaoNaData(versoes, d.emissao)?.id ?? null);
    }
  });

  it("toda divergência cita a base legal e tem esperado e encontrado", () => {
    for (const v of todos.flatMap((d) => d.divergencias)) {
      expect(v.baseLegal.norma, v.id).not.toBe("");
      expect(v.esperado, v.id).not.toBe(v.encontrado);
    }
  });

  it("o relatório principal abrange duas Versões e mostra cada uma", () => {
    const r = resumir(documentosDaAuditoria("aud_5k8n2"));
    expect(r.versoes.map((x) => x.versao.id)).toEqual(["T-0043", "T-0042"]);
  });

  it("documento não conferido nunca entra na conta dos sem divergência", () => {
    const r = resumir(documentosDaAuditoria("aud_8c1d5"));
    expect(r.situacoes["nao-conferido"]).toBe(2);
    expect(r.situacoes.conforme).toBe(2);
    expect(Object.values(r.situacoes).reduce((s, n) => s + n, 0)).toBe(r.documentos);
  });

  it("Itens fora do catálogo vêm sem repetição", () => {
    const docs = documentosDaAuditoria("aud_5k8n2");
    const u = itensDesconhecidos([...docs, ...docs]);
    expect(u.length).toBe(itensDesconhecidos(docs).length);
    expect(u[0]?.documentos.length).toBe(2);
  });
});

describe("porta de dados", () => {
  it("Auditoria de outra Empresa atendida não é encontrada", async () => {
    expect(await obterAuditoria("e_3x8d4w", "aud_5k8n2")).toBeNull();
    expect((await listarAuditorias("e_3x8d4w", {})).total).toBe(0);
  });

  it("o filtro de período traz as Auditorias que tocam o mês", async () => {
    const r = await listarAuditorias("e_7k2m9q", { periodo: "2026-10" });
    expect(r.linhas.map((a) => a.numero)).toEqual(["0003", "0002"]);
  });

  it("a lista de documentos vem da maior para a menor gravidade", async () => {
    const docs = documentosDaAuditoria("aud_5k8n2");
    const p = await listarDocumentos(docs, {});
    expect(p.linhas[0]?.divergencias.some((v) => v.gravidade === "alta")).toBe(true);
    expect(p.paginas).toBe(2);
  });
});
