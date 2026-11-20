import type {
  EmpresaAtendida,
  Importacao,
  Item,
  PreviaDaPlanilha,
  Problema,
  ResultadoDaImportacao,
} from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";
import { verificarIsolamentoEntreContas } from "./harness/isolamento.ts";

let h: Harness;
let dono: ContaDeTeste;
beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
});
afterAll(() => h.encerrar());

const json = (corpo: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(corpo),
});
const problema = async (r: Response) => (await r.json()) as Problema;

let cnpjs = 5000;
const novaEmpresa = async (conta: ContaDeTeste) => {
  const r = await conta.requisitar(
    "/empresas-atendidas",
    json({
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: "Empresa Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    }),
  );
  expect(r.status).toBe(201);
  return (await r.json()) as EmpresaAtendida;
};
// Conta Pro (o Gratuito só cadastra uma Empresa atendida) com `n` Empresas atendidas.
const contaComEmpresas = async (n = 1) => {
  const conta = await h.criarConta();
  await dono.requisitar(`/admin/contas/${conta.id}/plano`, json({ plano: "pro", motivo: "Teste" }));
  const empresas = [];
  for (let i = 0; i < n; i++) empresas.push(await novaEmpresa(conta));
  return { conta, empresas: empresas as [EmpresaAtendida, ...EmpresaAtendida[]] };
};

const csv = (linhas: string[][], separador = ";") =>
  new File([linhas.map((l) => l.join(separador)).join("\n")], "itens.csv", { type: "text/csv" });
const xlsx = async (linhas: string[][]) =>
  new File(
    [
      await writeXlsxFile(
        linhas.map((l) => l.map((value) => ({ value, type: String }))),
      ).toBuffer(),
    ],
    "itens.xlsx",
  );

const CABECALHO = ["Descrição do produto", "NCM", "Unidade", "Preço"];
const mapa = { colunaDescricao: "0", colunaCodigo: "1", colunaUnidade: "2" };

const formulario = (arquivo: File, campos: Record<string, string> = {}) => {
  const f = new FormData();
  f.set("arquivo", arquivo);
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return { method: "POST", body: f };
};
const previa = (c: ContaDeTeste, empresaId: string, arquivo: File) =>
  c.requisitar(`/empresas-atendidas/${empresaId}/importacoes/previa`, formulario(arquivo));
const importar = (
  c: ContaDeTeste,
  empresaId: string,
  arquivo: File,
  campos: Record<string, string> = mapa,
) => c.requisitar(`/empresas-atendidas/${empresaId}/importacoes`, formulario(arquivo, campos));
const importado = async (...args: Parameters<typeof importar>) => {
  const r = await importar(...args);
  expect(r.status).toBe(201);
  return (await r.json()) as Importacao;
};
const resultado = async (c: ContaDeTeste, empresaId: string, id: string, consulta = "") => {
  const r = await c.requisitar(`/empresas-atendidas/${empresaId}/importacoes/${id}${consulta}`);
  expect(r.status).toBe(200);
  return (await r.json()) as ResultadoDaImportacao;
};
const itens = async (c: ContaDeTeste, empresaId: string) =>
  (
    (await (
      await c.requisitar(`/empresas-atendidas/${empresaId}/itens?tamanhoPagina=100`)
    ).json()) as { itens: Item[] }
  ).itens;

describe("prévia da planilha", () => {
  it("devolve colunas, primeiras linhas e a sugestão de mapeamento, sem gravar nada", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const linhas = Array.from({ length: 8 }, (_, i) => [`Item ${i}`, "48191000", "UN", "10"]);

    const r = await previa(conta, empresa.id, csv([CABECALHO, ...linhas]));

    expect(r.status).toBe(200);
    const corpo = (await r.json()) as PreviaDaPlanilha;
    expect(corpo).toMatchObject({
      formato: "csv",
      colunas: CABECALHO,
      linhas: 8,
      sugestao: { colunaDescricao: 0, colunaCodigo: 1, colunaUnidade: 2 },
    });
    expect(corpo.previa).toHaveLength(5);
    expect(corpo.previa[0]).toEqual(["Item 0", "48191000", "UN", "10"]);
    expect(await itens(conta, empresa.id)).toHaveLength(0);
  });

  it("lê XLSX e CSV com vírgula, e nomeia coluna de cabeçalho vazio", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;

    const doXlsx = (await (
      await previa(conta, empresa.id, await xlsx([CABECALHO, ["Parafuso", "73181500", "CX", "1"]]))
    ).json()) as PreviaDaPlanilha;
    const doCsv = (await (
      await previa(
        conta,
        empresa.id,
        csv(
          [
            ["Descrição", "", "NBS"],
            ["Consultoria", "x", "x"],
          ],
          ",",
        ),
      )
    ).json()) as PreviaDaPlanilha;

    expect(doXlsx).toMatchObject({ formato: "xlsx", colunas: CABECALHO, linhas: 1 });
    expect(doCsv.colunas).toEqual(["Descrição", "Coluna 2", "NBS"]);
    expect(doCsv.sugestao).toMatchObject({ colunaDescricao: 0, colunaCodigo: 2 });
  });

  it("lê CSV em Windows-1252", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    // "Descrição;Unidade\nAção" em Windows-1252 (ç = 0xE7, ã = 0xE3).
    const bytes = Uint8Array.from([
      ...Buffer.from("Descri"),
      0xe7,
      0xe3,
      ...Buffer.from("o;Unidade\nA"),
      0xe7,
      0xe3,
      ...Buffer.from("o;UN"),
    ]);

    const r = await previa(conta, empresa.id, new File([bytes], "antigo.csv"));

    const corpo = (await r.json()) as PreviaDaPlanilha;
    expect(corpo.colunas).toEqual(["Descrição", "Unidade"]);
    expect(corpo.previa[0]).toEqual(["Ação", "UN"]);
  });
});

describe("importação", () => {
  it("cria os Itens sem Classificação, deduz o tipo pelo código e guarda o relatório por linha", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const arquivo = csv([
      CABECALHO,
      ["Caixa de papelão", "4819.10.00", "cx", "10"],
      ["Consultoria fiscal", "1.1506.11.00", "hr", "20"],
      ["Item sem código", "", "UN", "1"],
      [],
      ["", "48191000", "UN", "1"],
      ["Código curto", "1234", "UN", "1"],
      ["Sem unidade", "48191000", "", "1"],
      ["Caixa de papelão", "48191000", "UN", "10"],
    ]);

    const imp = await importado(conta, empresa.id, arquivo);

    expect(imp).toMatchObject({
      arquivo: "itens.csv",
      formato: "csv",
      lidas: 7,
      aceitas: 3,
      rejeitadas: 4,
    });
    const criados = await itens(conta, empresa.id);
    expect(criados.map((i) => [i.descricao, i.tipo, i.codigo, i.unidade, i.estado]).sort()).toEqual(
      [
        ["Caixa de papelão", "mercadoria", "48191000", "CX", "sem-classificacao"],
        ["Consultoria fiscal", "servico", "115061100", "HR", "sem-classificacao"],
        ["Item sem código", "mercadoria", null, "UN", "sem-classificacao"],
      ],
    );
    const rejeitadas = await resultado(conta, empresa.id, imp.id, "?situacao=rejeitadas");
    expect(rejeitadas.linhas.map((l) => [l.linha, l.motivo])).toEqual([
      [6, "Informe a descrição do Item"],
      [7, "O NCM tem 8 dígitos. Confira ou deixe em branco."],
      [8, "Informe a unidade"],
      [9, "Repete a linha 2 da planilha (mesma descrição e mesmo NCM ou NBS)."],
    ]);
    expect(rejeitadas.linhas[0]?.celulas).toEqual(["", "48191000", "UN", "1"]);
    const aceitas = await resultado(conta, empresa.id, imp.id, "?situacao=aceitas");
    expect(aceitas.linhas.map((l) => l.linha)).toEqual([2, 3, 4]);
    expect(aceitas.paginacao.totalItens).toBe(3);
  });

  it("importa XLSX", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;

    const imp = await importado(
      conta,
      empresa.id,
      await xlsx([CABECALHO, ["Parafuso sextavado", "73181500", "CX", "1"]]),
    );

    expect(imp).toMatchObject({ formato: "xlsx", lidas: 1, aceitas: 1, rejeitadas: 0 });
    expect((await itens(conta, empresa.id))[0]?.descricao).toBe("Parafuso sextavado");
  });

  it("rejeita Item que já está no catálogo (sem diferença de acento, caixa e espaços) e não o altera", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    await importado(
      conta,
      empresa.id,
      csv([CABECALHO, ["Caixa de papelão", "48191000", "UN", ""]]),
    );

    const imp = await importado(
      conta,
      empresa.id,
      csv([
        CABECALHO,
        ["  CAIXA  DE PAPELAO ", "48191000", "CX", ""],
        ["Caixa de papelão", "", "UN", ""],
        ["Caixa de papelão", "48191000", "UN", ""],
      ]),
    );

    expect(imp).toMatchObject({ lidas: 3, aceitas: 1, rejeitadas: 2 });
    const rejeitadas = (await resultado(conta, empresa.id, imp.id, "?situacao=rejeitadas")).linhas;
    expect(rejeitadas.map((l) => [l.linha, l.motivo])).toEqual([
      [2, "Já existe no catálogo, com a mesma descrição e o mesmo NCM ou NBS."],
      [4, "Já existe no catálogo, com a mesma descrição e o mesmo NCM ou NBS."],
    ]);
    const todos = await itens(conta, empresa.id);
    expect(todos).toHaveLength(2);
    expect(todos.find((i) => i.codigo === "48191000")?.unidade).toBe("UN");
  });

  it("completa com zero à esquerda o NCM de 7 dígitos que o Excel encurtou, e avisa na linha", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;

    const imp = await importado(
      conta,
      empresa.id,
      csv([CABECALHO, ["Cavalo reprodutor", "1012100", "UN", ""], ["Caixa", "48191000", "UN", ""]]),
    );

    expect(imp).toMatchObject({ aceitas: 2, rejeitadas: 0 });
    expect(
      (await resultado(conta, empresa.id, imp.id, "?situacao=aceitas")).linhas.map((l) => l.motivo),
    ).toEqual(["NCM completado com zero à esquerda: 01012100.", null]);
    expect(
      (await itens(conta, empresa.id)).find((i) => i.descricao === "Cavalo reprodutor"),
    ).toMatchObject({
      tipo: "mercadoria",
      codigo: "01012100",
    });
  });

  it("duas importações simultâneas da mesma planilha não duplicam Itens", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const linhas = [
      CABECALHO,
      ...Array.from({ length: 50 }, (_, i) => [`Item ${i}`, "48191000", "UN", ""]),
    ];

    const [a, b] = await Promise.all([
      importado(conta, empresa.id, csv(linhas)),
      importado(conta, empresa.id, csv(linhas)),
    ]);

    expect(a.aceitas + b.aceitas).toBe(50);
    expect(a.rejeitadas + b.rejeitadas).toBe(50);
    expect(await itens(conta, empresa.id)).toHaveLength(50);
  });

  it("usa o tipo padrão para Item sem código e UN quando não há coluna de unidade", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;

    await importado(conta, empresa.id, csv([["Serviço"], ["Limpeza"]]), {
      colunaDescricao: "0",
      tipoPadrao: "servico",
    });

    expect((await itens(conta, empresa.id))[0]).toMatchObject({ tipo: "servico", unidade: "UN" });
  });

  it("com a coluna errada mapeada, rejeita as linhas com o motivo e não cria Item", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;

    // A coluna 3 (Preço) como NCM: nenhum valor tem 8 dígitos.
    const imp = await importado(
      conta,
      empresa.id,
      csv([CABECALHO, ["Caixa", "48191000", "UN", "10"], ["Fita", "39191000", "UN", "5"]]),
      { colunaDescricao: "0", colunaCodigo: "3", colunaUnidade: "2" },
    );

    expect(imp).toMatchObject({ lidas: 2, aceitas: 0, rejeitadas: 2 });
    expect(await itens(conta, empresa.id)).toHaveLength(0);
  });

  it("recusa mapeamento de coluna que a planilha não tem, ou sem descrição", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const arquivo = csv([CABECALHO, ["Caixa", "48191000", "UN", "10"]]);

    const inexistente = await importar(conta, empresa.id, arquivo, { colunaDescricao: "9" });
    const semDescricao = await importar(conta, empresa.id, arquivo, { colunaCodigo: "1" });

    expect(inexistente.status).toBe(400);
    expect((await problema(inexistente)).campos?.[0]?.caminho).toBe("colunaDescricao");
    expect(semDescricao.status).toBe(400);
    expect(await itens(conta, empresa.id)).toHaveLength(0);
  });

  it("recusa a planilha inteira acima de 5.000 linhas, e aceita exatamente 5.000", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const linhas = (n: number) => Array.from({ length: n }, (_, i) => [`Item ${i}`, "", "UN", ""]);

    const demais = await importar(conta, empresa.id, csv([CABECALHO, ...linhas(5001)]));
    const limite = await importado(conta, empresa.id, csv([CABECALHO, ...linhas(5000)]));

    expect(demais.status).toBe(422);
    expect((await problema(demais)).codigo).toBe("planilha_grande_demais");
    expect(limite).toMatchObject({ lidas: 5000, aceitas: 5000 });
    expect(
      (
        await h.sql`select count(*)::int as n from catalogo.item where empresa_id = ${empresa.id}`
      )[0]?.n,
    ).toBe(5000);
  });

  it("recusa arquivo acima de 2 MB, formato fora de CSV e XLSX, planilha vazia e arquivo ilegível", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const codigoDe = async (r: Response) => [r.status, (await problema(r)).codigo];

    const grande = new File(["a;b\n", "x".repeat(2 * 1024 * 1024)], "grande.csv");
    const naoEPlanilha = new File(["%PDF-1.4"], "nota.pdf");
    const xlsFalso = new File(["não sou um zip"], "falso.xlsx");
    const csvDeZip = new File([Uint8Array.from([0x50, 0x4b, 3, 4])], "falso.csv");
    const soCabecalho = csv([CABECALHO]);
    const zipQuebrado = new File([Uint8Array.from([0x50, 0x4b, 3, 4, 1, 2, 3])], "quebrado.xlsx");

    expect(await codigoDe(await importar(conta, empresa.id, grande))).toEqual([
      413,
      "arquivo_grande_demais",
    ]);
    expect(await codigoDe(await importar(conta, empresa.id, naoEPlanilha))).toEqual([
      415,
      "formato_nao_suportado",
    ]);
    expect(await codigoDe(await importar(conta, empresa.id, xlsFalso))).toEqual([
      415,
      "formato_nao_suportado",
    ]);
    expect(await codigoDe(await importar(conta, empresa.id, csvDeZip))).toEqual([
      415,
      "formato_nao_suportado",
    ]);
    expect(await codigoDe(await importar(conta, empresa.id, soCabecalho))).toEqual([
      422,
      "planilha_vazia",
    ]);
    expect(await codigoDe(await importar(conta, empresa.id, zipQuebrado))).toEqual([
      422,
      "planilha_ilegivel",
    ]);
    expect(await itens(conta, empresa.id)).toHaveLength(0);
  });

  it("não importa em Empresa atendida arquivada, mas o resultado antigo continua legível", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const imp = await importado(conta, empresa.id, csv([CABECALHO, ["Caixa", "", "UN", ""]]));
    await conta.requisitar(`/empresas-atendidas/${empresa.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ arquivada: true }),
    });

    const r = await importar(conta, empresa.id, csv([CABECALHO, ["Outro", "", "UN", ""]]));
    const p = await previa(conta, empresa.id, csv([CABECALHO, ["Outro", "", "UN", ""]]));

    expect([r.status, (await problema(r)).codigo]).toEqual([409, "empresa_atendida_arquivada"]);
    expect(p.status).toBe(409);
    expect((await resultado(conta, empresa.id, imp.id)).aceitas).toBe(1);
    expect(await itens(conta, empresa.id)).toHaveLength(1);
  });

  it("exporta as linhas rejeitadas em CSV, com as colunas originais, e neutraliza fórmulas", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const imp = await importado(
      conta,
      empresa.id,
      csv([CABECALHO, ["Boa", "48191000", "UN", "1"], ["=SOMA(A1)", "1234", "UN", "2"]]),
    );

    const r = await conta.requisitar(
      `/empresas-atendidas/${empresa.id}/importacoes/${imp.id}/rejeitadas.csv`,
    );

    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("text/csv");
    expect(Buffer.from(await r.arrayBuffer()).toString("utf8")).toBe(
      "﻿Linha;Motivo;Descrição do produto;NCM;Unidade;Preço\r\n" +
        "3;O NCM tem 8 dígitos. Confira ou deixe em branco.;'=SOMA(A1);1234;UN;2\r\n",
    );
  });

  it("pagina as linhas do resultado", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const imp = await importado(
      conta,
      empresa.id,
      csv([CABECALHO, ...Array.from({ length: 45 }, (_, i) => ["", String(i), "UN", ""])]),
    );

    const pagina = await resultado(conta, empresa.id, imp.id, "?situacao=rejeitadas&pagina=3");

    expect(pagina.linhas).toHaveLength(5);
    expect(pagina.paginacao).toMatchObject({ pagina: 3, totalItens: 45, totalPaginas: 3 });
  });
});

it("publica as rotas da importação no OpenAPI, com o arquivo como binário", async () => {
  const r = await h.requisitar("/openapi.json");

  const doc = (await r.json()) as { paths: Record<string, Record<string, unknown>> };
  expect(r.status).toBe(200);
  expect(Object.keys(doc.paths).filter((p) => p.includes("/importacoes"))).toHaveLength(4);
  expect(JSON.stringify(doc.paths["/empresas-atendidas/{empresaId}/importacoes"])).toContain(
    '"format":"binary"',
  );
});

describe("isolamento da importação", () => {
  it("a outra Conta e a outra Empresa atendida recebem 404 em prévia e importação, e nada é criado", async () => {
    const { conta, empresas } = await contaComEmpresas(2);
    const [empresa, outraEmpresa] = empresas as [EmpresaAtendida, EmpresaAtendida];
    const intrusa = await h.criarConta();
    const arquivo = csv([CABECALHO, ["Caixa", "", "UN", ""]]);

    const daIntrusa = [
      await previa(intrusa, empresa.id, arquivo),
      await importar(intrusa, empresa.id, arquivo),
      await importar(conta, "empresa-inexistente", arquivo),
    ];
    const imp = await importado(conta, empresa.id, arquivo);
    // Resultado de uma Empresa lido pela URL de outra Empresa da mesma Conta.
    const naOutra = await conta.requisitar(
      `/empresas-atendidas/${outraEmpresa.id}/importacoes/${imp.id}`,
    );

    expect(daIntrusa.map((r) => r.status)).toEqual([404, 404, 404]);
    expect(naOutra.status).toBe(404);
    expect(await itens(conta, outraEmpresa.id)).toHaveLength(0);
    expect(await itens(conta, empresa.id)).toHaveLength(1);
  });

  it("exige sessão", async () => {
    const { empresas } = await contaComEmpresas();
    const [empresa] = empresas;
    const f = formulario(csv([CABECALHO, ["Caixa", "", "UN", ""]]), mapa);

    const r = await h.requisitar(`/empresas-atendidas/${empresa.id}/importacoes`, f);

    expect(r.status).toBe(401);
  });
});

const criarImportacao = async (dona: ContaDeTeste) => {
  await dono.requisitar(`/admin/contas/${dona.id}/plano`, json({ plano: "pro", motivo: "Teste" }));
  const empresa = await novaEmpresa(dona);
  const imp = await importado(dona, empresa.id, csv([CABECALHO, ["Caixa", "1", "UN", ""]]));
  return `/empresas-atendidas/${empresa.id}/importacoes/${imp.id}`;
};
verificarIsolamentoEntreContas(() => h, {
  nome: "resultado da importação",
  criar: criarImportacao,
  acessos: [{ metodo: "GET" }],
});
verificarIsolamentoEntreContas(() => h, {
  nome: "CSV das linhas rejeitadas",
  criar: async (dona) => `${await criarImportacao(dona)}/rejeitadas.csv`,
  acessos: [{ metodo: "GET" }],
});
