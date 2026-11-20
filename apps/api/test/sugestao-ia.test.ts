import type { extrairTabelas } from "@conferai/motor/oraculo/extracao";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { carregarConfig } from "../src/config.ts";
import { inicioDoMes } from "../src/periodo.ts";
import { montarRequisicaoAnthropic } from "../src/sugestao-ia/anthropic.ts";
import { ORCAMENTO_IA_USD_MENSAL } from "../src/sugestao-ia/configuracao.ts";
import type {
  EntradaModeloIA,
  PortaModeloIA,
  SaidaModeloIA,
} from "../src/sugestao-ia/porta-modelo-ia.ts";
import { criarModeloSimulado } from "../src/sugestao-ia/simulado.ts";
import { validarSaida } from "../src/sugestao-ia/validacao.ts";
import { gravarVersaoDeConsulta } from "../src/tabelas/carregar-inicial.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, type Harness } from "./harness/harness.ts";

const retratoMotorMinimo = {
  versaoBanco: "V0000",
  classificacoes: [],
  aliquotasAdValorem: [],
} as unknown as ReturnType<typeof extrairTabelas>;

const COD_NCM = "0101.21.00";
const CCLASS = "000001";

let h: Harness;
let versaoId: string;

const gravarVersaoMinima = async () => {
  const r = await gravarVersaoDeConsulta(
    h.sql,
    {
      ncms: [
        {
          codigo: COD_NCM,
          descricao: "Bovinos vivos",
          inicioVigencia: "2026-01-01",
          fimVigencia: null,
        },
      ],
      nbs: [],
      situacoesTributarias: [
        { codigo: "000", descricao: "Integral", inicioVigencia: "2026-01-01", fimVigencia: null },
      ],
      classificacoesTributarias: [
        {
          codigo: CCLASS,
          descricao: "Integral",
          situacaoCodigo: "000",
          tipoAliquota: "Padrão",
          fundamentacaoLegal: "LC 214/2025",
          inicioVigencia: "2026-01-01",
          fimVigencia: null,
        },
      ],
      vinculosNcmClassificacao: [{ ncm: COD_NCM, classificacaoCodigo: CCLASS }],
      vinculosNbsClassificacao: [],
    },
    retratoMotorMinimo,
    {
      codigoReceita: "VTEST",
      dataPublicacao: "2026-11-09",
      tagOrigem: "1.7.2",
      commitOrigem: "ia",
      chaveOrigem: "teste:ia",
    },
  );
  versaoId = r.versaoId;
};

const empresaDa = async (conta: ContaDeTeste) => {
  const r = await conta.requisitar("/empresas-atendidas", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      cnpj: gerarCnpj(77),
      razaoSocial: "Empresa IA Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    }),
  });
  expect(r.status).toBe(201);
  return (await r.json()) as { id: string };
};

const sugerir = (conta: ContaDeTeste, empresaId: string, extra: Record<string, unknown> = {}) =>
  conta.requisitar("/sugestoes-ia/classificacao", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      empresaAtendidaId: empresaId,
      versaoTabelasId: versaoId,
      item: { descricao: "Bovino vivo para reprodução", ncm: COD_NCM, unidade: "UN", ...extra },
    }),
  });

beforeAll(async () => {
  h = await criarHarness();
  await gravarVersaoMinima();
});
afterAll(() => h.encerrar());

describe("modelo simulado", () => {
  it("é determinístico para a mesma entrada", async () => {
    const modelo = criarModeloSimulado();
    const entrada: EntradaModeloIA = {
      descricao: "Parafuso zincado",
      ncm: COD_NCM,
      versaoTabelasId: versaoId,
      trechosLegais: [],
      candidatosCClassTrib: [{ codigo: CCLASS, descricao: "Integral", cst: "000" }],
    };
    const a = await modelo.sugerir(entrada);
    const b = await modelo.sugerir(entrada);
    expect(a).toEqual(b);
  });
});

describe("validação da saída", () => {
  const saidaBase: SaidaModeloIA = {
    ncm: COD_NCM,
    cst: "000",
    cClassTrib: CCLASS,
    confianca: 0.9,
    justificativa: "ok",
    fundamentos: [{ trechoId: "trecho-1", trecho: "texto" }],
  };

  it("marca aRevisar quando cClassTrib não vale para o NCM", async () => {
    const r = await validarSaida(
      { ...saidaBase, cClassTrib: "999999" },
      {
        sql: h.sql,
        versaoTabelasId: versaoId,
        ncm: COD_NCM,
        trechosRecuperados: [{ trechoId: "trecho-1" } as never],
        candidatosCClassTrib: new Set([CCLASS]),
        limiarConfianca: 0.7,
      },
    );
    expect(r.aRevisar).toBe(true);
    expect(r.motivos.some((m) => m.includes("cClassTrib"))).toBe(true);
  });

  it("marca aRevisar quando a base legal não está no contexto", async () => {
    const r = await validarSaida(saidaBase, {
      sql: h.sql,
      versaoTabelasId: versaoId,
      ncm: COD_NCM,
      trechosRecuperados: [],
      candidatosCClassTrib: new Set([CCLASS]),
      limiarConfianca: 0.7,
    });
    expect(r.aRevisar).toBe(true);
    expect(r.motivos.some((m) => m.includes("base legal"))).toBe(true);
  });

  it("marca aRevisar com confiança abaixo do limiar", async () => {
    const r = await validarSaida(
      { ...saidaBase, confianca: 0.2 },
      {
        sql: h.sql,
        versaoTabelasId: versaoId,
        ncm: COD_NCM,
        trechosRecuperados: [{ trechoId: "trecho-1" } as never],
        candidatosCClassTrib: new Set([CCLASS]),
        limiarConfianca: 0.7,
      },
    );
    expect(r.aRevisar).toBe(true);
    expect(r.motivos.some((m) => m.includes("confiança"))).toBe(true);
  });
});

describe("sugerirClassificacao via HTTP", () => {
  it("usa cache na segunda chamada idêntica", async () => {
    let chamadas = 0;
    const modelo: PortaModeloIA = {
      sugerir: async (entrada) => {
        chamadas++;
        return criarModeloSimulado().sugerir(entrada);
      },
    };
    const local = await criarHarness({ modeloIA: modelo });
    const conta = await local.criarConta();
    await gravarVersaoDeConsulta(
      local.sql,
      {
        ncms: [
          {
            codigo: COD_NCM,
            descricao: "Bovinos",
            inicioVigencia: "2026-01-01",
            fimVigencia: null,
          },
        ],
        nbs: [],
        situacoesTributarias: [
          { codigo: "000", descricao: "Integral", inicioVigencia: "2026-01-01", fimVigencia: null },
        ],
        classificacoesTributarias: [
          {
            codigo: CCLASS,
            descricao: "Integral",
            situacaoCodigo: "000",
            tipoAliquota: "Padrão",
            fundamentacaoLegal: "LC 214/2025",
            inicioVigencia: "2026-01-01",
            fimVigencia: null,
          },
        ],
        vinculosNcmClassificacao: [{ ncm: COD_NCM, classificacaoCodigo: CCLASS }],
        vinculosNbsClassificacao: [],
      },
      retratoMotorMinimo,
      {
        codigoReceita: "VTEST2",
        dataPublicacao: "2026-11-10",
        tagOrigem: "1.7.2",
        commitOrigem: "ia2",
        chaveOrigem: "teste:ia2",
      },
    );
    const vid = (
      await local.sql<
        { id: string }[]
      >`select id from tabelas.versao order by sequencia desc limit 1`
    )[0]?.id as string;
    const emp = await empresaDa(conta);
    const corpo = {
      empresaAtendidaId: emp.id,
      versaoTabelasId: vid,
      item: { descricao: "Cache teste bovino", ncm: COD_NCM },
    };
    const r1 = await conta.requisitar("/sugestoes-ia/classificacao", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const r2 = await conta.requisitar("/sugestoes-ia/classificacao", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(chamadas).toBe(1);
    await local.encerrar();
  });

  it("bloqueia quando o orçamento mensal estourou", async () => {
    const conta = await h.criarConta();
    const emp = await empresaDa(conta);
    const periodo = inicioDoMes(new Date());
    const limite = ORCAMENTO_IA_USD_MENSAL.gratuito;
    await h.sql`
      insert into sugestao_ia.orcamento_mensal (conta_id, periodo, custo_usd)
      values (${conta.id}, ${periodo}, ${String(limite)})
      on conflict (conta_id, periodo) do update set custo_usd = ${String(limite)}
    `;
    const r = await sugerir(conta, emp.id);
    expect(r.status).toBe(402);
    expect(((await r.json()) as { codigo: string }).codigo).toBe("orcamento_de_ia_atingido");
  });
});

describe("adaptador Anthropic", () => {
  it("monta requisição com cache_control no prefixo e tool use", () => {
    const { init } = montarRequisicaoAnthropic(
      {
        descricao: "Item",
        ncm: COD_NCM,
        versaoTabelasId: versaoId,
        trechosLegais: [],
        candidatosCClassTrib: [],
      },
      "chave-teste",
    );
    const corpo = JSON.parse(init.body as string);
    expect(corpo.system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(corpo.tool_choice).toEqual({ type: "tool", name: "sugerir_classificacao" });
    expect(init.headers).toMatchObject({ "x-api-key": "chave-teste" });
  });

  it("não chama fetch real nos testes do adaptador", async () => {
    const fetchFalso = vi.fn(async () =>
      Response.json({
        content: [
          {
            type: "tool_use",
            name: "sugerir_classificacao",
            input: {
              cst: "000",
              cClassTrib: CCLASS,
              confianca: 0.9,
              justificativa: "ok",
              fundamentos: [],
            },
          },
        ],
        usage: { input_tokens: 100, output_tokens: 50 },
      }),
    );
    const { criarAnthropic } = await import("../src/sugestao-ia/anthropic.ts");
    const { criarLogger } = await import("../src/logs.ts");
    const log = criarLogger("silent");
    const porta = criarAnthropic({ apiKey: "k", log, fetch: fetchFalso });
    await porta.sugerir({
      descricao: "x",
      ncm: COD_NCM,
      versaoTabelasId: versaoId,
      trechosLegais: [],
      candidatosCClassTrib: [{ codigo: CCLASS, descricao: "d", cst: "000" }],
    });
    expect(fetchFalso).toHaveBeenCalledOnce();
  });
});

describe("configuração do módulo", () => {
  const base = { DATABASE_URL: "postgres://x", BETTER_AUTH_SECRET: "x".repeat(32) };
  it("recusa modo simulado de IA em produção sem chave Anthropic", () => {
    expect(() =>
      carregarConfig({
        ...base,
        NODE_ENV: "production",
        PROVEDORES_SIMULADOS: "false",
      }),
    ).toThrow(/ANTHROPIC/);
  });
});

describe("isolamento entre Contas", () => {
  it("recusa Empresa atendida de outra Conta", async () => {
    const dona = await h.criarConta();
    const intrusa = await h.criarConta();
    const emp = await empresaDa(dona);
    expect((await sugerir(intrusa, emp.id)).status).toBe(404);
    expect((await sugerir(dona, emp.id)).status).toBe(200);
  });
});
