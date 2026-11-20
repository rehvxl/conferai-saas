import { resolve } from "node:path";
import type { ComparacaoSimulacao, ListaSimulacoes, Simulacao } from "@conferai/contratos";
import { calcularTributos } from "@conferai/motor";
import readXlsxFile from "read-excel-file/node";
import { extractText, getDocumentProxy } from "unpdf";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { paraSaida } from "../../../packages/motor/oraculo/comparar.ts";
import { extrairRetrato } from "../src/tabelas/retrato.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";
import { verificarIsolamentoEntreContas } from "./harness/isolamento.ts";

const DB_ORACULO = resolve(
  import.meta.dirname,
  "../../../packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db",
);
const DATA = "2026-06-15";
const NCM = "39269030";
const CST = "200";
const CCLASS = "200030";

let h: Harness;
let dono: ContaDeTeste;
let versaoVigente: string;
let versaoAntiga: string;

const enviar = (conta: ContaDeTeste, metodo: string, caminho: string, corpo?: unknown) =>
  conta.requisitar(caminho, {
    method: metodo,
    ...(corpo !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  });

const entradaBase = (extra: Record<string, unknown> = {}) => ({
  dataOperacao: DATA,
  uf: "SP",
  municipio: "Campinas",
  itens: [
    {
      ncm: NCM,
      cst: CST,
      cClassTrib: CCLASS,
      valor: "100.00",
      quantidade: "1",
    },
  ],
  ...extra,
});

const esperadoMotor = () => {
  const { tabelas } = { tabelas: extrairRetrato(DB_ORACULO) };
  const r = calcularTributos(
    { data: DATA, cst: CST, cClassTrib: CCLASS, baseCalculo: "100.00", quantidade: "1", ncm: NCM },
    tabelas,
  );
  if (!r) throw new Error("motor não retornou resultado");
  return paraSaida(r);
};

const gravarVersao = async (sequencia: number, vigente: boolean, rotulo: string) => {
  const retrato = extrairRetrato(DB_ORACULO);
  const [v] = await h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (
      ${sequencia}, ${rotulo}, ${DATA}, 'V0073', '1.7.2', 'teste',
      ${`teste:simulacao-${sequencia}`}, ${vigente}, ${JSON.stringify(retrato)}::jsonb
    ) returning id`;
  if (!v?.id) throw new Error("versão não criada");
  const id = v.id;
  await h.sql`insert into tabelas.classificacao_tributaria
    (versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota, fundamentacao_legal, inicio_vigencia)
    values (${id}, ${CCLASS}, ${"Classificação teste"}, ${"classificacao teste"}, ${CST}, 'Padrão', ${"LC 214/2025"}, '2026-01-01')`;
  await h.sql`insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo) values (${id}, ${NCM}, ${CCLASS})`;
  return id;
};

let cnpjs = 700;
const contaComEmpresa = async (pro = true) => {
  const conta = await h.criarConta();
  if (pro)
    await enviar(dono, "POST", `/admin/contas/${conta.id}/plano`, {
      plano: "pro",
      motivo: "Teste",
    });
  const r = await enviar(conta, "POST", "/empresas-atendidas", {
    cnpj: gerarCnpj(cnpjs++),
    razaoSocial: "Empresa Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Campinas",
    uf: "SP",
    regime: "Lucro Presumido",
  });
  expect(r.status).toBe(201);
  return { conta, empresa: (await r.json()) as { id: string } };
};

beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
  versaoAntiga = await gravarVersao(0, false, "Versão teste antiga");
  versaoVigente = await gravarVersao(1, true, "Versão teste vigente");
});
afterAll(() => h.encerrar());

describe("Simulação CBS/IBS/IS", () => {
  it("simula item avulso conferindo totais com o motor", async () => {
    const { conta } = await contaComEmpresa();
    const motor = esperadoMotor();
    const r = await enviar(conta, "POST", "/simulacoes/avulsas", entradaBase());
    expect(r.status).toBe(200);
    const s = (await r.json()) as Simulacao;
    expect(s.salva).toBe(false);
    expect(s.resultado.totais.cbs).toBe(motor.cbs.valor);
    expect(s.resultado.totais.ibs).toBe(motor.vIBS);
  });

  it("marca Classificação não confirmada", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await enviar(conta, "POST", `/empresas-atendidas/${empresa.id}/itens`, {
      descricao: "Peça plástica",
      tipo: "mercadoria",
      codigo: NCM,
      unidade: "un",
    });
    expect(item.status).toBe(201);
    const itemId = ((await item.json()) as { id: string }).id;
    const r = await enviar(conta, "POST", `/empresas-atendidas/${empresa.id}/simulacoes`, {
      ...entradaBase(),
      itens: [{ itemId, valor: "100.00", quantidade: "1" }],
    });
    expect(r.status).toBe(201);
    const s = (await r.json()) as Simulacao;
    expect(s.resultado.classificacaoNaoConfirmada).toBe(true);
    expect(s.resultado.itens[0]?.classificacaoNaoConfirmada).toBe(true);
  });

  it("simula Item confirmado sem o aviso", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await enviar(conta, "POST", `/empresas-atendidas/${empresa.id}/itens`, {
      descricao: "Peça plástica",
      tipo: "mercadoria",
      codigo: NCM,
      unidade: "un",
    });
    const itemId = ((await item.json()) as { id: string }).id;
    await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/itens/${itemId}/classificacao/confirmar`,
    );
    const motor = esperadoMotor();
    const r = await enviar(conta, "POST", `/empresas-atendidas/${empresa.id}/simulacoes`, {
      ...entradaBase(),
      itens: [{ itemId, valor: "100.00", quantidade: "1" }],
    });
    expect(r.status).toBe(201);
    const s = (await r.json()) as Simulacao;
    expect(s.resultado.classificacaoNaoConfirmada).toBe(false);
    expect(s.resultado.totais.cbs).toBe(motor.cbs.valor);
  });

  it("recusa entrada inválida do motor", async () => {
    const { conta } = await contaComEmpresa();
    const r = await enviar(conta, "POST", "/simulacoes/avulsas", {
      ...entradaBase(),
      itens: [{ ncm: NCM, cst: CST, cClassTrib: "999999", valor: "100.00", quantidade: "1" }],
    });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
  });

  it("resolve Versão pela data do fato gerador", async () => {
    const { conta } = await contaComEmpresa();
    const r = await enviar(conta, "POST", "/simulacoes/avulsas", {
      ...entradaBase({ dataOperacao: "2025-01-01" }),
    });
    expect([200, 404, 409]).toContain(r.status);
  });

  it("refaz com a Versão vigente e devolve comparação", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const criar = await enviar(conta, "POST", `/empresas-atendidas/${empresa.id}/simulacoes`, {
      ...entradaBase(),
      versaoTabelasId: versaoAntiga,
    });
    expect(criar.status).toBe(201);
    const original = (await criar.json()) as Simulacao;
    const refazer = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes/${original.id}/refazer`,
    );
    expect(refazer.status).toBe(201);
    const comp = (await refazer.json()) as ComparacaoSimulacao;
    expect(comp.refeita.simulacaoOriginalId).toBe(original.id);
    expect(comp.refeita.resultado.versao.id).toBe(versaoVigente);
  });

  it("lista com UF e total de Itens, busca por número ou descrição e filtra as desatualizadas", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const caminho = `/empresas-atendidas/${empresa.id}/simulacoes`;
    const antiga = (await (
      await enviar(conta, "POST", caminho, {
        ...entradaBase({ versaoTabelasId: versaoAntiga }),
        itens: [{ ...entradaBase().itens[0], descricao: "Parafuso de aço" }],
      })
    ).json()) as Simulacao;
    const recente = (await (
      await enviar(conta, "POST", caminho, {
        ...entradaBase(),
        itens: [
          { ...entradaBase().itens[0], descricao: "Caixa de 100%_" },
          { ...entradaBase().itens[0], descricao: "Tampa" },
        ],
      })
    ).json()) as Simulacao;
    const listar = async (consulta: string) =>
      (await (await enviar(conta, "GET", `${caminho}${consulta}`)).json()) as ListaSimulacoes;
    const todas = await listar("");
    expect(todas.totalSalvas).toBe(2);
    expect(todas.simulacoes.map((s) => [s.uf, s.totalItens])).toEqual([
      ["SP", 2],
      ["SP", 1],
    ]);
    const porDescricao = await listar("?q=parafuso");
    expect(porDescricao.simulacoes.map((s) => s.id)).toEqual([antiga.id]);
    expect(porDescricao.totalSalvas).toBe(2);
    expect((await listar(`?q=${recente.numero}`)).simulacoes.map((s) => s.id)).toEqual([
      recente.id,
    ]);
    // % e _ da busca valem como texto, não como curinga.
    expect((await listar("?q=100%25_")).simulacoes).toHaveLength(1);
    expect((await listar("?q=%25")).simulacoes).toHaveLength(1);
    expect((await listar("?desatualizadas=1")).simulacoes.map((s) => s.id)).toEqual([antiga.id]);
  });

  it("respeita o limite do Plano", async () => {
    const { conta } = await contaComEmpresa(false);
    for (let i = 0; i < 20; i++) {
      expect((await enviar(conta, "POST", "/simulacoes/avulsas", entradaBase())).status).toBe(200);
    }
    expect((await enviar(conta, "POST", "/simulacoes/avulsas", entradaBase())).status).toBe(402);
  });

  it("salva a avulsa na Empresa atendida sem consumir de novo, uma vez, só pela própria Conta", async () => {
    const { conta, empresa } = await contaComEmpresa(false);
    let ultima: Simulacao | undefined;
    for (let i = 0; i < 20; i++) {
      const r = await enviar(conta, "POST", "/simulacoes/avulsas", entradaBase());
      expect(r.status).toBe(200);
      ultima = (await r.json()) as Simulacao;
    }
    const avulsa = ultima as Simulacao;
    const salvar = (c: typeof conta, empresaId: string) =>
      enviar(c, "POST", `/empresas-atendidas/${empresaId}/simulacoes/da-avulsa`, {
        simulacaoAvulsaId: avulsa.id,
      });

    const outra = await contaComEmpresa();
    expect((await salvar(outra.conta, outra.empresa.id)).status).toBe(404);

    // Limite do mês já usado nas 20 avulsas: salvar não é uma Simulação nova.
    const r = await salvar(conta, empresa.id);
    expect(r.status).toBe(201);
    const salva = (await r.json()) as Simulacao;
    expect(salva).toMatchObject({ salva: true, empresaId: empresa.id });
    expect(salva.resultado.totais).toEqual(avulsa.resultado.totais);
    expect((await salvar(conta, empresa.id)).status).toBe(404);
  });

  it("não altera Simulação gravada", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const criar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes`,
      entradaBase(),
    );
    const s = (await criar.json()) as Simulacao;
    expect(
      (await enviar(conta, "PUT", `/empresas-atendidas/${empresa.id}/simulacoes/${s.id}`, {}))
        .status,
    ).toBe(404);
  });
});

describe("exportação de Simulação gravada", () => {
  it("gera PDF com Versão das tabelas em todas as páginas e totais iguais aos salvos", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const criar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes`,
      entradaBase(),
    );
    const s = (await criar.json()) as Simulacao;
    const r = await conta.requisitar(`/simulacoes/${s.id}/exportar.pdf`);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("application/pdf");
    const pdf = await getDocumentProxy(new Uint8Array(await r.arrayBuffer()));
    const { text, totalPages } = await extractText(pdf, { mergePages: false });
    expect(totalPages).toBeGreaterThan(0);
    for (const pagina of text) {
      expect(pagina).toContain("Versão das tabelas");
    }
    const texto = text.join("\n");
    expect(texto).toContain(s.resultado.totais.devido);
    expect(texto).toContain(s.resultado.totais.cbs);
    expect(texto).toContain(s.resultado.totais.ibs);
  });

  it("gera XLSX com totais numéricos iguais aos salvos", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const criar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes`,
      entradaBase(),
    );
    const s = (await criar.json()) as Simulacao;
    const r = await conta.requisitar(`/simulacoes/${s.id}/exportar.xlsx`);
    expect(r.status).toBe(200);
    const bruto = await readXlsxFile(await r.arrayBuffer());
    const planilha = (
      Array.isArray(bruto) &&
      bruto[0] &&
      typeof bruto[0] === "object" &&
      bruto[0] !== null &&
      "data" in bruto[0]
        ? (bruto as { data: (string | number | null)[][] }[])[0]?.data
        : bruto
    ) as (string | number | null)[][];
    const totaisLinha = planilha.find((row) => row[0] === "Totais");
    expect(totaisLinha).toBeDefined();
    const devido = Number(totaisLinha?.[11]);
    expect(devido).toBeCloseTo(Number.parseFloat(s.resultado.totais.devido), 2);
    const cab = String(planilha[0]?.[0] ?? "");
    expect(cab).toContain("Versão das tabelas");
  });

  it("gera CSV com BOM e separador ;", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const criar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes`,
      entradaBase(),
    );
    const s = (await criar.json()) as Simulacao;
    const r = await conta.requisitar(`/simulacoes/${s.id}/exportar.csv`);
    expect(r.status).toBe(200);
    const bruto = Buffer.from(await r.arrayBuffer());
    expect(bruto[0]).toBe(0xef);
    expect(bruto[1]).toBe(0xbb);
    expect(bruto[2]).toBe(0xbf);
    const texto = bruto.toString("utf8");
    expect(texto).toContain(";");
    expect(texto).toContain("Versão das tabelas");
    expect(texto).toContain(`;${Number.parseFloat(s.resultado.totais.devido)}`);
  });

  it("devolve 404 para Simulação inexistente", async () => {
    const { conta } = await contaComEmpresa();
    expect((await conta.requisitar("/simulacoes/inexistente-id/exportar.pdf")).status).toBe(404);
  });

  it("devolve 404 na exportação para outra Conta", async () => {
    const [dona, intrusa] = await Promise.all([h.criarConta(), h.criarConta()]);
    await enviar(dono, "POST", `/admin/contas/${dona.id}/plano`, { plano: "pro", motivo: "Teste" });
    const er = await enviar(dona, "POST", "/empresas-atendidas", {
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: "Exportação Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    });
    expect(er.status).toBe(201);
    const empresaId = ((await er.json()) as { id: string }).id;
    const criar = await enviar(
      dona,
      "POST",
      `/empresas-atendidas/${empresaId}/simulacoes`,
      entradaBase(),
    );
    const s = (await criar.json()) as Simulacao;
    expect((await intrusa.requisitar(`/simulacoes/${s.id}/exportar.pdf`)).status).toBe(404);
  });
});

verificarIsolamentoEntreContas(() => h, {
  nome: "simulacao",
  criar: async (dona) => {
    const er = await enviar(dona, "POST", "/empresas-atendidas", {
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: "Isolamento Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    });
    const empresa = (await er.json()) as { id: string };
    const r = await enviar(
      dona,
      "POST",
      `/empresas-atendidas/${empresa.id}/simulacoes`,
      entradaBase(),
    );
    expect(r.status).toBe(201);
    const s = (await r.json()) as Simulacao;
    return `/empresas-atendidas/${empresa.id}/simulacoes/${s.id}`;
  },
  acessos: [{ metodo: "GET" }],
});
