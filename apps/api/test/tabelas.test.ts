import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarVersaoOficial } from "../src/tabelas/carregar-inicial.ts";
import { criarHarness } from "./harness/harness.ts";

const ORACULO_DB = resolve(
  import.meta.dirname,
  "../../../packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db",
);

describe("módulo tabelas", () => {
  const h = {} as Awaited<ReturnType<typeof criarHarness>>;

  beforeAll(async () => {
    Object.assign(h, await criarHarness());

    if (existsSync(ORACULO_DB)) {
      await carregarVersaoOficial(h.sql, ORACULO_DB);
      const segundo = await carregarVersaoOficial(h.sql, ORACULO_DB);
      expect(segundo.criada).toBe(false);
    } else {
      await h.sql`
        insert into tabelas.versao (
          sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem,
          chave_origem, vigente, retrato_motor
        ) values (
          0, 'Versão 00', '2026-11-09', 'V0073', '1.7.2', 'teste', 'teste:minimo', true, '{}'::jsonb
        )
      `;
      const versao = await h.sql<
        { id: string }[]
      >`select id from tabelas.versao where chave_origem = 'teste:minimo'`;
      const id = versao[0]?.id;
      if (!id) throw new Error("seed da versão de teste falhou");
      await h.sql`
        insert into tabelas.ncm (versao_id, codigo, descricao, descricao_busca, inicio_vigencia, fundamentacao_legal_resumo)
        values (${id}, '01012100', 'Reprodutores de raça pura', 'reprodutores de raca pura', '2026-01-01', 'LC 214/2025')
      `;
      await h.sql`
        insert into tabelas.classificacao_tributaria (
          versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota,
          fundamentacao_legal, inicio_vigencia
        ) values (
          ${id}, '200034', 'Classificação de teste', 'classificacao de teste', '01', 'Padrão',
          'LC 214/2025, art. 125', '2026-01-01'
        )
      `;
      await h.sql`
        insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo)
        values (${id}, '01012100', '200034')
      `;
    }
  });

  afterAll(() => h.encerrar());

  it("lista versões das tabelas", async () => {
    const res = await h.app.request("/tabelas/versoes");
    expect(res.status).toBe(200);
    const corpo = (await res.json()) as { versoes: { vigente: boolean }[] };
    expect(corpo.versoes.length).toBeGreaterThan(0);
    expect(corpo.versoes.some((v) => v.vigente)).toBe(true);
  });

  const ncmComVinculo = existsSync(ORACULO_DB) ? "01069000" : "01012100";

  it("busca NCM por código", async () => {
    const res = await h.app.request(`/tabelas/ncm?busca=${ncmComVinculo}&tamanhoPagina=5`);
    expect(res.status).toBe(200);
    const corpo = (await res.json()) as {
      itens: { codigo: string }[];
      versao: { vigente: boolean };
    };
    expect(corpo.itens.some((i) => i.codigo === ncmComVinculo)).toBe(true);
    expect(corpo.versao.vigente).toBe(true);
  });

  it("detalha NCM com fundamentação legal das classificações", async () => {
    const res = await h.app.request(`/tabelas/ncm/${ncmComVinculo}`);
    expect(res.status).toBe(200);
    const corpo = (await res.json()) as {
      codigo: string;
      classificacoes: { fundamentacaoLegal: string }[];
    };
    expect(corpo.codigo).toBe(ncmComVinculo);
    expect(corpo.classificacoes.length).toBeGreaterThan(0);
    expect(corpo.classificacoes[0]?.fundamentacaoLegal.length).toBeGreaterThan(0);
  });

  it("busca cClassTrib por texto", async () => {
    const res = await h.app.request("/tabelas/c-class-trib?busca=200034");
    expect(res.status).toBe(200);
    const corpo = (await res.json()) as { itens: { codigo: string }[] };
    if (!existsSync(ORACULO_DB)) {
      expect(corpo.itens.some((i) => i.codigo === "200034")).toBe(true);
    } else {
      expect(corpo.itens.length).toBeGreaterThan(0);
    }
  });

  it("escapa curingas % e _ na busca NCM", async () => {
    const versoes = await h.sql<
      { id: string }[]
    >`select id from tabelas.versao where vigente limit 1`;
    const versaoId = versoes[0]?.id;
    if (!versaoId) throw new Error("versão vigente ausente no teste");

    await h.sql`
      insert into tabelas.ncm (
        versao_id, codigo, descricao, descricao_busca, inicio_vigencia
      ) values (
        ${versaoId}, 'WCARD001', 'Produto com 50% de teor', 'produto com 50% de teor', '2099-01-01'
      )
    `;

    const resLiteral = await h.app.request("/tabelas/ncm?busca=50%25&tamanhoPagina=100");
    expect(resLiteral.status).toBe(200);
    const literal = (await resLiteral.json()) as { itens: { codigo: string }[] };
    expect(literal.itens.some((i) => i.codigo === "WCARD001")).toBe(true);

    const resTotal = await h.app.request("/tabelas/ncm?tamanhoPagina=1");
    const totalGeral = ((await resTotal.json()) as { paginacao: { totalItens: number } }).paginacao
      .totalItens;

    const resCuringa = await h.app.request("/tabelas/ncm?busca=%25&tamanhoPagina=1");
    const totalCuringa = ((await resCuringa.json()) as { paginacao: { totalItens: number } })
      .paginacao.totalItens;
    expect(totalCuringa).toBeLessThan(totalGeral);
  });

  it("retorna 404 para código inexistente", async () => {
    const res = await h.app.request("/tabelas/ncm/99999999");
    expect(res.status).toBe(404);
    const corpo = (await res.json()) as { codigo: string };
    expect(corpo.codigo).toBe("codigo_tabela_nao_encontrado");
  });
});
