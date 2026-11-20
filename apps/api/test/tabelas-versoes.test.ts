import type { extrairTabelas } from "@conferai/motor/oraculo/extracao";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gravarVersaoDeConsulta } from "../src/tabelas/carregar-inicial.ts";
import { criarHarness } from "./harness/harness.ts";

const retratoMotorMinimo = {
  versaoBanco: "V0000",
  classificacoes: [],
  aliquotasAdValorem: [],
} as unknown as ReturnType<typeof extrairTabelas>;

const ncm = (
  codigo: string,
  descricao: string,
  inicioVigencia = "2026-01-01",
  fimVigencia: string | null = null,
) => ({
  codigo,
  descricao,
  inicioVigencia,
  fimVigencia,
});
const cst = [
  { codigo: "000", descricao: "Integral", inicioVigencia: "2026-01-01", fimVigencia: null },
];
const classificacao = (tipoAliquota: string) => ({
  codigo: "000001",
  descricao: "Integral",
  situacaoCodigo: "000",
  tipoAliquota,
  fundamentacaoLegal: "LC 214/2025",
  inicioVigencia: "2026-01-01",
  fimVigencia: null,
});

// Três Versões com mudanças conhecidas:
//   00 (09/11/2026): A tem duas vigências (texto novo a partir de 21/11), B existe.
//   01 (01/12/2026): A é reescrito, B sai, C e a NBS entram, a classificação muda de tipo e de alíquota.
//   02 (10/01/2027): só C muda de texto.
type Mudanca = { tipo: string; versao: { rotulo: string }; versaoAnterior: { rotulo: string } };
const COD_A = "01012100";
const COD_B = "01012900";
const COD_C = "01013000";

describe("tabelas: consulta por data, diferenças entre Versões e histórico", () => {
  const h = {} as Awaited<ReturnType<typeof criarHarness>>;
  const ids: string[] = [];
  const id = (n: number) => ids[n] as string;

  const gravar = async (
    n: number,
    dataPublicacao: string,
    consulta: Omit<
      Parameters<typeof gravarVersaoDeConsulta>[1],
      "vinculosNcmClassificacao" | "vinculosNbsClassificacao"
    >,
  ) => {
    const r = await gravarVersaoDeConsulta(
      h.sql,
      {
        ...consulta,
        // Toda Versão real vincula NCM a cClassTrib.
        vinculosNcmClassificacao: [{ ncm: COD_A, classificacaoCodigo: "000001" }],
        vinculosNbsClassificacao: [],
      },
      retratoMotorMinimo,
      {
        codigoReceita: `V007${n}`,
        dataPublicacao,
        tagOrigem: "1.7.2",
        commitOrigem: `c${n}`,
        chaveOrigem: `teste:${n}`,
      },
    );
    ids.push(r.versaoId);
  };

  const json = async (caminho: string) => {
    const res = await h.app.request(caminho);
    // biome-ignore lint/suspicious/noExplicitAny: o corpo é lido por caminho, como o cliente faria.
    return { status: res.status, corpo: (await res.json()) as any };
  };

  beforeAll(async () => {
    Object.assign(h, await criarHarness());
    await gravar(0, "2026-11-09", {
      ncms: [
        ncm(COD_A, "Reprodutores", "2026-01-01", "2026-11-20"),
        ncm(COD_A, "Reprodutores (nova redação)", "2026-11-21"),
        ncm(COD_B, "Outros"),
      ],
      nbs: [],
      situacoesTributarias: cst,
      classificacoesTributarias: [classificacao("Padrão")],
    });
    await gravar(1, "2026-12-01", {
      ncms: [ncm(COD_A, "Reprodutores de raça pura", "2026-11-21"), ncm(COD_C, "Cavalos")],
      nbs: [
        {
          codigo: "101010000",
          descricao: "Serviço de teste",
          lc116: "1.01",
          inicioVigencia: "2026-01-01",
          fimVigencia: null,
        },
      ],
      situacoesTributarias: cst,
      classificacoesTributarias: [classificacao("Reduzida")],
    });
    await gravar(2, "2027-01-10", {
      ncms: [ncm(COD_A, "Reprodutores de raça pura", "2026-11-21"), ncm(COD_C, "Cavalos de sela")],
      nbs: [
        {
          codigo: "101010000",
          descricao: "Serviço de teste",
          lc116: "1.01",
          inicioVigencia: "2026-01-01",
          fimVigencia: null,
        },
      ],
      situacoesTributarias: cst,
      classificacoesTributarias: [classificacao("Reduzida")],
    });
    for (const [versaoId, valor] of [
      [id(0), "0.9000"],
      [id(1), "1.0000"],
      [id(2), "1.0000"],
    ] as const) {
      await h.sql`
        insert into tabelas.aliquota_classificacao (versao_id, classificacao_codigo, tributo, valor, inicio_vigencia)
        values (${versaoId}, '000001', 'cbs', ${valor}, '2026-01-01')
      `;
    }
  });

  afterAll(() => h.encerrar());

  describe("consulta por data", () => {
    it("resolve a Versão vigente na data", async () => {
      const antes = await json("/tabelas/ncm?em=2026-11-30");
      expect(antes.corpo.versao.rotulo).toBe("Versão 00");
      const dia = await json("/tabelas/ncm?em=2026-12-01");
      expect(dia.corpo.versao.rotulo).toBe("Versão 01");
      const depois = await json("/tabelas/ncm?em=2030-01-01");
      expect(depois.corpo.versao.rotulo).toBe("Versão 02");
    });

    it("antes da primeira Versão não há o que consultar", async () => {
      const r = await json("/tabelas/ncm?em=2026-01-01");
      expect(r.status).toBe(404);
      expect(r.corpo.codigo).toBe("versao_tabelas_inexistente_para_data");
    });

    it("traz o código como estava na data, na vigência que a cobre", async () => {
      const antiga = await json(`/tabelas/ncm/${COD_A}?em=2026-11-15`);
      expect(antiga.corpo.versao.rotulo).toBe("Versão 00");
      expect(antiga.corpo.descricao).toBe("Reprodutores");
      const nova = await json(`/tabelas/ncm/${COD_A}?em=2026-11-25`);
      expect(nova.corpo.descricao).toBe("Reprodutores (nova redação)");
      const outraVersao = await json(`/tabelas/ncm/${COD_A}?em=2026-12-15`);
      expect(outraVersao.corpo.versao.rotulo).toBe("Versão 01");
      expect(outraVersao.corpo.descricao).toBe("Reprodutores de raça pura");
    });

    it("código que ainda não existia na data é 404", async () => {
      const r = await json(`/tabelas/ncm/${COD_C}?em=2026-11-30`);
      expect(r.status).toBe(404);
      expect(r.corpo.codigo).toBe("codigo_tabela_nao_encontrado");
    });
  });

  describe("diferenças entre Versões", () => {
    it("lista o que foi acrescentado, removido e alterado em cada tabela", async () => {
      const r = await json(`/tabelas/diferencas?de=${id(0)}&para=${id(1)}`);
      expect(r.status).toBe(200);
      expect(r.corpo.de.rotulo).toBe("Versão 00");
      expect(r.corpo.para.rotulo).toBe("Versão 01");
      expect(r.corpo.totais).toEqual({ acrescentados: 2, removidos: 1, alterados: 2 });

      const tabela = (nome: string) =>
        r.corpo.tabelas.find((t: { tabela: string }) => t.tabela === nome);
      expect(tabela("ncm").totais).toEqual({ acrescentados: 1, removidos: 1, alterados: 1 });
      expect(tabela("ncm").truncado).toBe(false);
      expect(tabela("ncm").mudancas).toEqual([
        {
          codigo: COD_A,
          tipo: "alterado",
          descricao: "Reprodutores de raça pura",
          campos: [
            {
              rotulo: "Descrição",
              antes: "Reprodutores (nova redação)",
              depois: "Reprodutores de raça pura",
            },
          ],
        },
        { codigo: COD_B, tipo: "removido", descricao: "Outros", campos: [] },
        { codigo: COD_C, tipo: "acrescentado", descricao: "Cavalos", campos: [] },
      ]);
      expect(tabela("nbs").totais).toEqual({ acrescentados: 1, removidos: 0, alterados: 0 });
      expect(tabela("cst").totais).toEqual({ acrescentados: 0, removidos: 0, alterados: 0 });
      expect(tabela("cclasstrib").mudancas[0].campos).toEqual([
        { rotulo: "Tipo de alíquota", antes: "Padrão", depois: "Reduzida" },
        {
          rotulo: "Alíquotas",
          antes: "CBS 0,9000% desde 01/01/2026",
          depois: "CBS 1,0000% desde 01/01/2026",
        },
      ]);
    });

    it("compara Versões que não são vizinhas e vale na outra direção", async () => {
      const r = await json(`/tabelas/diferencas?de=${id(0)}&para=${id(2)}`);
      const ncmC = r.corpo.tabelas
        .find((t: { tabela: string }) => t.tabela === "ncm")
        .mudancas.find((m: { codigo: string }) => m.codigo === COD_C);
      expect(ncmC).toMatchObject({ tipo: "acrescentado", descricao: "Cavalos de sela" });

      const volta = await json(`/tabelas/diferencas?de=${id(1)}&para=${id(0)}`);
      expect(volta.corpo.totais).toEqual({ acrescentados: 1, removidos: 2, alterados: 2 });
    });

    it("a mesma Versão não difere de si", async () => {
      const r = await json(`/tabelas/diferencas?de=${id(1)}&para=${id(1)}`);
      expect(r.corpo.totais).toEqual({ acrescentados: 0, removidos: 0, alterados: 0 });
    });

    it("usa o diff que a sincronização guardou, e recalcula o que está em formato antigo", async () => {
      const guardado = {
        totais: { acrescentados: 99, removidos: 0, alterados: 0 },
        tabelas: [],
      };
      await h.sql`
        insert into tabelas.diff_versao (versao_anterior_id, versao_nova_id, resumo)
        values (${id(0)}, ${id(1)}, ${JSON.stringify(guardado)}::jsonb)
        on conflict (versao_nova_id) do update set resumo = excluded.resumo
      `;
      const lido = await json(`/tabelas/diferencas?de=${id(0)}&para=${id(1)}`);
      expect(lido.corpo.totais.acrescentados).toBe(99);

      await h.sql`
        update tabelas.diff_versao set resumo = '{"contagens":{},"codigos":{}}'::jsonb
        where versao_nova_id = ${id(1)}
      `;
      const antigo = await json(`/tabelas/diferencas?de=${id(0)}&para=${id(1)}`);
      expect(antigo.corpo.totais).toEqual({ acrescentados: 2, removidos: 1, alterados: 2 });
    });

    it("Versão que não existe é 404; id mal formado é 400", async () => {
      const inexistente = await json(
        `/tabelas/diferencas?de=${id(0)}&para=00000000-0000-4000-8000-000000000000`,
      );
      expect(inexistente.status).toBe(404);
      expect(inexistente.corpo.codigo).toBe("versao_tabelas_nao_encontrada");
      expect((await json(`/tabelas/diferencas?de=x&para=${id(0)}`)).status).toBe(400);
      expect((await json("/tabelas/diferencas")).status).toBe(400);
    });
  });

  describe("histórico de um código", () => {
    it("lista as Versões em que o código muda, da mais nova para a mais antiga", async () => {
      const r = await json(`/tabelas/ncm/${COD_C}/historico`);
      expect(r.status).toBe(200);
      expect(
        r.corpo.mudancas.map((m: Mudanca) => [m.versao.rotulo, m.versaoAnterior.rotulo, m.tipo]),
      ).toEqual([
        ["Versão 02", "Versão 01", "alterado"],
        ["Versão 01", "Versão 00", "acrescentado"],
      ]);
      expect(r.corpo.mudancas[0].campos).toEqual([
        { rotulo: "Descrição", antes: "Cavalos", depois: "Cavalos de sela" },
      ]);
    });

    it("não lista Versão em que o código ficou igual, e a primeira Versão é só ponto de partida", async () => {
      const r = await json(`/tabelas/ncm/${COD_A}/historico`);
      expect(r.corpo.mudancas.map((m: Mudanca) => m.versao.rotulo)).toEqual(["Versão 01"]);
    });

    it("código removido aparece como removido", async () => {
      const r = await json(`/tabelas/ncm/${COD_B}/historico`);
      expect(r.corpo.mudancas).toMatchObject([
        { tipo: "removido", descricao: "Outros", versao: { rotulo: "Versão 01" } },
      ]);
    });

    it("vale para NBS e cClassTrib", async () => {
      const nbs = await json("/tabelas/nbs/101010000/historico");
      expect(nbs.corpo.mudancas).toMatchObject([
        { tipo: "acrescentado", versao: { rotulo: "Versão 01" } },
      ]);
      const c = await json("/tabelas/c-class-trib/000001/historico");
      expect(c.corpo.mudancas).toMatchObject([
        { tipo: "alterado", versao: { rotulo: "Versão 01" } },
      ]);
    });

    it("código que nunca existiu é 404", async () => {
      const r = await json("/tabelas/ncm/99999999/historico");
      expect(r.status).toBe(404);
      expect(r.corpo.codigo).toBe("codigo_tabela_nao_encontrado");
    });
  });

  describe("estado da sincronização", () => {
    const estado = () => json("/tabelas/sincronizacao").then((r) => r.corpo);

    it("sem sincronização registrada vale a carga da Versão mais recente", async () => {
      const e = await estado();
      expect(e.desatualizada).toBe(false);
      expect(e.ultimaFalhaEm).toBeNull();
      expect(Date.now() - Date.parse(e.ultimaSincronizacaoEm)).toBeLessThan(60_000);
    });

    it("sincronização bem-sucedida há mais de 48 horas deixa as tabelas possivelmente desatualizadas", async () => {
      await h.sql`
        insert into tabelas.sincronizacao_estado (id, ultima_sucesso_em, ultima_tentativa_em)
        values (1, now() - interval '47 hours', now() - interval '47 hours')
        on conflict (id) do update set ultima_sucesso_em = excluded.ultima_sucesso_em,
          ultima_tentativa_em = excluded.ultima_tentativa_em, ultimo_erro = null
      `;
      expect((await estado()).desatualizada).toBe(false);

      await h.sql`update tabelas.sincronizacao_estado set ultima_sucesso_em = now() - interval '49 hours' where id = 1`;
      const e = await estado();
      expect(e.desatualizada).toBe(true);
      expect(Date.now() - Date.parse(e.ultimaSincronizacaoEm)).toBeGreaterThan(48 * 3_600_000);
    });

    it("mostra a falha pendente e a esquece quando a sincronização volta a dar certo", async () => {
      await h.sql`
        update tabelas.sincronizacao_estado
        set ultima_tentativa_em = now(), ultimo_erro = 'falha ao consultar a Receita'
        where id = 1
      `;
      const falhou = await estado();
      expect(falhou.ultimaFalhaEm).not.toBeNull();
      expect(JSON.stringify(falhou)).not.toContain("Receita");

      await h.sql`
        update tabelas.sincronizacao_estado
        set ultima_sucesso_em = now(), ultima_tentativa_em = now(), ultimo_erro = null
        where id = 1
      `;
      const ok = await estado();
      expect(ok.ultimaFalhaEm).toBeNull();
      expect(ok.desatualizada).toBe(false);
    });
  });
});
