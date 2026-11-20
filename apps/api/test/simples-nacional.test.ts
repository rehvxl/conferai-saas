import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarVersaoOficial, gravarVersaoDeConsulta } from "../src/tabelas/carregar-inicial.ts";
import { criarHarness, type Harness } from "./harness/harness.ts";
import { LINHA_DE_ALIQUOTAS, tabelasSimplesDeTeste } from "./simples-tabelas-de-teste.ts";

// A Versão 00 tem as tabelas do Simples Nacional no retrato; a 01 (vigente) foi carregada sem elas.
const inserirVersao = (h: Harness, sequencia: number, retrato: unknown, vigente: boolean) =>
  h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (
      ${sequencia}, ${`Versão 0${sequencia}`}, ${`2026-11-0${sequencia + 1}`}, ${`V000${sequencia}`}, '1.7.2', 'teste',
      ${`teste:simples-${sequencia}`}, ${vigente}, ${JSON.stringify(retrato)}
    ) returning id
  `;

const json = (corpo: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(corpo),
});

const operacao = (extra: Record<string, unknown> = {}) => ({
  id: "1",
  versao: "1",
  data: "2027-03-10",
  tpDoc: "55",
  CRT: "1",
  aliquotasEfetivas: LINHA_DE_ALIQUOTAS,
  itens: [
    {
      numero: 1,
      cAtivSN: "01",
      cClassTrib: "000001",
      baseCalculo: "1000.00",
      valorImpostoSeletivo: "0.00",
    },
  ],
  ...extra,
});

describe("módulo simplesNacional", () => {
  let h: Harness;
  let comSimples: string;
  let semSimples: string;

  beforeAll(async () => {
    // Hoje, no teste, é 2027-03-10: a vigência padrão das consultas.
    h = await criarHarness({}, { agora: () => new Date("2027-03-10T15:00:00Z") });
    comSimples =
      (await inserirVersao(h, 0, { simples: tabelasSimplesDeTeste() }, false))[0]?.id ?? "";
    semSimples = (await inserirVersao(h, 1, {}, true))[0]?.id ?? "";
  });
  afterAll(() => h.encerrar());

  const get = async (caminho: string) => {
    const res = await h.app.request(caminho);
    return { status: res.status, corpo: JSON.parse(await res.text()) };
  };

  it("sem Simples na Versão vigente, avisa em vez de calcular (409)", async () => {
    const { status, corpo } = await get("/simples-nacional/atividades");
    expect(status).toBe(409);
    expect(corpo.codigo).toBe("tabelas_do_simples_indisponiveis");
  });

  it("lista as Atividades vigentes na data, com o aviso do PGDAS-D e a Versão", async () => {
    const { status, corpo } = await get(`/simples-nacional/atividades?versaoId=${comSimples}`);
    expect(status).toBe(200);
    expect(corpo.data).toBe("2027-03-10");
    expect(corpo.versao.id).toBe(comSimples);
    expect(corpo.atividades.map((a: { codigo: string }) => a.codigo)).toEqual([
      "01",
      "07",
      "09",
      "90",
    ]);
    expect(corpo.pgdasD).toMatchObject({ aliquotaEfetivaCoberta: false });
    expect(corpo.pgdasD.aviso).toContain("PGDAS-D");
  });

  it("antes da vigência não há Atividade", async () => {
    const { corpo } = await get(
      `/simples-nacional/atividades?versaoId=${comSimples}&data=2026-12-31`,
    );
    expect(corpo.atividades).toEqual([]);
  });

  it("filtra a disponibilidade pelos anexos configurados e pelo documento", async () => {
    const { corpo } = await get(
      `/simples-nacional/atividades?versaoId=${comSimples}&anexos=III,V&tpDoc=55`,
    );
    const por = Object.fromEntries(
      corpo.atividades.map((a: { codigo: string }) => [a.codigo, a]),
    ) as Record<string, { disponivel: boolean; anexosFaltantes: string[]; modoFatorR: string }>;
    expect(por["01"]).toMatchObject({ disponivel: false, anexosFaltantes: ["I"] });
    expect(por["09"]).toMatchObject({ disponivel: false, modoFatorR: "OPCIONAL" }); // 09 só vale em NFS-e
    expect(por["07"]?.disponivel).toBe(false);
  });

  it("recusa anexo inválido com a mensagem da Receita (400)", async () => {
    const { status, corpo } = await get(
      `/simples-nacional/atividades?versaoId=${comSimples}&anexos=X`,
    );
    expect(status).toBe(400);
    expect(corpo.codigo).toBe("anexo_invalido");
    expect(corpo.title).toContain("Anexo inválido: 'X'");
  });

  it("a data resolve a Versão, e data anterior à primeira Versão é 404", async () => {
    const antes = await get("/simples-nacional/atividades?em=2026-01-15");
    expect(antes.status).toBe(404);
    expect(antes.corpo.codigo).toBe("versao_tabelas_inexistente_para_data");
    // Em 2026-11-01 só a Versão 00 existe, e a vigência consultada é a mesma data.
    const { corpo } = await get("/simples-nacional/atividades?em=2026-11-01");
    expect(corpo.versao.id).toBe(comSimples);
    expect(corpo.data).toBe("2026-11-01");
  });

  it("devolve uma Atividade pelo código e 404 quando não existe", async () => {
    const achada = await get(`/simples-nacional/atividades/09?versaoId=${comSimples}`);
    expect(achada.status).toBe(200);
    expect(achada.corpo.atividade).toMatchObject({ codigo: "09", sujeitaFatorR: true });
    expect(achada.corpo.pgdasD.aliquotaEfetivaCoberta).toBe(false);
    const nada = await get(`/simples-nacional/atividades/77?versaoId=${comSimples}`);
    expect(nada.status).toBe(404);
    expect(nada.corpo.codigo).toBe("atividade_simples_nao_encontrada");
  });

  it("consulta a Classificação vigente com o efeito dela na receita bruta", async () => {
    const { status, corpo } = await get(
      `/simples-nacional/classificacoes/000001?versaoId=${comSimples}&tpDoc=55`,
    );
    expect(status).toBe(200);
    expect(corpo.classificacao).toMatchObject({
      codigo: "000001",
      tpRBSN: 1,
      naoImplementada: false,
      admissivelNoDocumento: true,
      tipoReceitaBruta: { codigo: 1, compoeReceita: true, fatorReceita: "1.0" },
    });
    expect(corpo.pgdasD.aliquotaEfetivaCoberta).toBe(false);
    const fora = await get(
      `/simples-nacional/classificacoes/000001?versaoId=${comSimples}&data=2026-12-31`,
    );
    expect(fora.status).toBe(404);
    expect(fora.corpo.codigo).toBe("classificacao_simples_nao_encontrada");
    const invalido = await get(`/simples-nacional/classificacoes/000001?tpDoc=abc`);
    expect(invalido.status).toBe(400);
  });

  it("simula CBS e IBS com a alíquota informada e traz o aviso do PGDAS-D", async () => {
    const res = await h.app.request(
      `/simples-nacional/simulacoes?versaoId=${comSimples}`,
      json(operacao()),
    );
    const corpo = JSON.parse(await res.text());
    expect(res.status, JSON.stringify(corpo)).toBe(200);
    expect(corpo.versao.id).toBe(comSimples);
    expect(corpo.objetos[0]).toMatchObject({
      estadoItem: "CALCULADO",
      tribCalc: { vCBSSN: "11.61", vIBSSN: "0.13", totalItem: "11.74" },
    });
    expect(corpo.total.totalTributos).toBe("11.74");
    expect(corpo.pgdasD).toMatchObject({ aliquotaEfetivaCoberta: false });
    expect(corpo.pgdasD.aviso).toContain("PGDAS-D");
  });

  it("recusa a Simulação inteira com os códigos VSN da Receita (422)", async () => {
    const res = await h.app.request(
      `/simples-nacional/simulacoes?versaoId=${comSimples}`,
      json(operacao({ data: "ontem", itens: [] })),
    );
    expect(res.status).toBe(422);
    expect(res.headers.get("content-type")).toContain("application/problem+json");
    const corpo = (await res.json()) as { codigo: string; erros: { codigo: string }[] };
    expect(corpo.codigo).toBe("simulacao_simples_recusada");
    expect(corpo.erros.map((e) => e.codigo)).toContain("VSN-012");
  });

  it("a Simulação em Versão sem as tabelas do Simples é 409", async () => {
    const res = await h.app.request(
      `/simples-nacional/simulacoes?versaoId=${semSimples}`,
      json(operacao()),
    );
    expect(res.status).toBe(409);
  });

  it("publica as rotas no OpenAPI", async () => {
    const { corpo } = await get("/openapi.json");
    expect(Object.keys(corpo.paths)).toEqual(
      expect.arrayContaining([
        "/simples-nacional/atividades",
        "/simples-nacional/atividades/{codigo}",
        "/simples-nacional/classificacoes/{codigo}",
        "/simples-nacional/simulacoes",
      ]),
    );
  });
});

// Com o banco oficial do oráculo (o e2e e quem rodou `construir-jar.sh` o têm): a carga inicial leva as tabelas
// do Simples Nacional para a Versão, e uma Versão carregada antes disso as recebe na carga seguinte.
const BANCO_OFICIAL = resolve(
  import.meta.dirname,
  "../../../packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db",
);

describe.skipIf(!existsSync(BANCO_OFICIAL))("Simples Nacional com a Versão oficial", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness();
    await carregarVersaoOficial(h.sql, BANCO_OFICIAL);
  });
  afterAll(() => h.encerrar());

  const atividades = async () =>
    (await (await h.app.request("/simples-nacional/atividades?data=2027-03-10")).json()) as {
      atividades: { codigo: string }[];
    };

  it("consulta as 15 Atividades do banco da Receita", async () => {
    expect((await atividades()).atividades).toHaveLength(15);
  });

  it("completa a Versão carregada sem as tabelas do Simples, sem criar outra", async () => {
    await h.sql`update tabelas.versao set retrato_motor = retrato_motor - 'simples'`;
    const sem = await h.app.request("/simples-nacional/atividades?data=2027-03-10");
    expect(sem.status).toBe(409);
    const recarga = await carregarVersaoOficial(h.sql, BANCO_OFICIAL);
    expect(recarga.criada).toBe(false);
    expect((await atividades()).atividades).toHaveLength(15);
    const versoes = await h.sql`select id from tabelas.versao`;
    expect(versoes).toHaveLength(1);
  });
});

// A Versão é imutável: a carga que a encontra já gravada só acrescenta `simples` quando falta, da mesma origem.
describe("completar a Versão com as tabelas do Simples Nacional", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness();
  });
  afterAll(() => h.encerrar());

  const consulta = {
    ncms: [{ codigo: "01012100", descricao: "x", inicioVigencia: "2026-01-01", fimVigencia: null }],
    nbs: [],
    situacoesTributarias: [
      { codigo: "000", descricao: "x", inicioVigencia: "2026-01-01", fimVigencia: null },
    ],
    classificacoesTributarias: [
      {
        codigo: "000001",
        descricao: "x",
        situacaoCodigo: "000",
        tipoAliquota: "Padrão",
        fundamentacaoLegal: "x",
        inicioVigencia: "2026-01-01",
        fimVigencia: null,
      },
    ],
    vinculosNcmClassificacao: [{ ncm: "01012100", classificacaoCodigo: "000001" }],
    vinculosNbsClassificacao: [],
  };
  const retrato = (simples?: unknown) =>
    ({
      classificacoes: [],
      aliquotasAdValorem: [],
      ...(simples !== undefined && { simples }),
    }) as never;
  const meta = (chaveOrigem: string) => ({
    codigoReceita: "V0073",
    dataPublicacao: "2026-11-09",
    tagOrigem: "1.7.2",
    commitOrigem: "teste",
    chaveOrigem,
  });
  const retratoGravado = async (chave: string) =>
    (await h.sql`select retrato_motor from tabelas.versao where chave_origem = ${chave}`)[0]
      ?.retrato_motor;

  it("acrescenta `simples` à Versão que não o tem, sem mudar mais nada nem criar outra Versão", async () => {
    const chave = "teste:completar";
    await gravarVersaoDeConsulta(h.sql, consulta as never, retrato(), meta(chave));
    const antes = await retratoGravado(chave);
    expect(antes).not.toHaveProperty("simples");
    const recarga = await gravarVersaoDeConsulta(
      h.sql,
      consulta as never,
      retrato({ versaoTabelas: "V1" }),
      meta(chave),
    );
    expect(recarga.criada).toBe(false);
    const depois = await retratoGravado(chave);
    expect(depois).toEqual({ ...antes, simples: { versaoTabelas: "V1" } });
    expect(await h.sql`select id from tabelas.versao where chave_origem = ${chave}`).toHaveLength(
      1,
    );
  });

  it("repetir a carga não muda o retrato, e `simples` já presente nunca é alterado", async () => {
    const chave = "teste:repetir";
    await gravarVersaoDeConsulta(
      h.sql,
      consulta as never,
      retrato({ versaoTabelas: "V1" }),
      meta(chave),
    );
    const gravado = await retratoGravado(chave);
    for (const outro of [{ versaoTabelas: "V1" }, { versaoTabelas: "OUTRO" }, undefined]) {
      await gravarVersaoDeConsulta(h.sql, consulta as never, retrato(outro), meta(chave));
      expect(await retratoGravado(chave)).toEqual(gravado);
    }
  });

  it("não toca a Versão de outra origem", async () => {
    await gravarVersaoDeConsulta(h.sql, consulta as never, retrato(), meta("teste:origem-a"));
    const a = await retratoGravado("teste:origem-a");
    await gravarVersaoDeConsulta(
      h.sql,
      consulta as never,
      retrato({ versaoTabelas: "V1" }),
      meta("teste:origem-b"),
    );
    expect(await retratoGravado("teste:origem-a")).toEqual(a);
  });
});
