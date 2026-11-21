import type {
  Classificacao,
  ContagemDeItens,
  EmpresaAtendida,
  Item,
  PlanoDaConta,
  Problema,
} from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inicioDoMes } from "../src/periodo.ts";
import { ORCAMENTO_IA_USD_MENSAL } from "../src/sugestao-ia/configuracao.ts";
import { VERSAO_PROMPT } from "../src/sugestao-ia/prompt.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";
import { verificarIsolamentoEntreContas } from "./harness/isolamento.ts";

// NCM 48191000: um cClassTrib só (a regra responde). 22021000: dois (a tabela não responde sozinha).
// 11111111: sem vínculo. NBS 100100100: um só. cClassTrib 200099 existe, mas sem vínculo com o NCM.
const NCM_UNICO = "48191000";
const NCM_UNICO_2 = "48192000";
const NCM_AMBIGUO = "22021000";
const NCM_SEM_VINCULO = "11111111";
const NBS_UNICO = "100100100";

let h: Harness;
let dono: ContaDeTeste;
let versao1: string;
let versao2: string | undefined;

const inserirVersao = async (sequencia: number, vigente: boolean) => {
  const [v] = await h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (
      ${sequencia}, ${`Versão 0${sequencia}`}, ${`2026-11-${String(sequencia + 1).padStart(2, "0")}`}, ${`V000${sequencia}`}, '1.7.2', 'teste',
      ${`teste:classificacao-${sequencia}`}, ${vigente}, '{}'::jsonb
    ) returning id`;
  const id = v?.id ?? "";
  const cClassTrib = (codigo: string, cst: string, lei: string) =>
    h.sql`insert into tabelas.classificacao_tributaria
      (versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota, fundamentacao_legal, inicio_vigencia)
      values (${id}, ${codigo}, ${`Classificação ${codigo}`}, ${`classificacao ${codigo}`}, ${cst}, 'Padrão', ${lei}, '2026-01-01')`;
  await cClassTrib("200034", "200", "LC 214/2025, art. 125");
  await cClassTrib("200001", "010", "LC 214/2025, art. 9");
  await cClassTrib("200002", "011", "LC 214/2025, art. 10");
  await cClassTrib("200099", "410", "LC 214/2025, art. 99");
  const vinculo = (ncm: string, codigo: string) =>
    h.sql`insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo) values (${id}, ${ncm}, ${codigo})`;
  await vinculo(NCM_UNICO, "200034");
  await vinculo(NCM_UNICO_2, "200001");
  await vinculo(NCM_AMBIGUO, "200001");
  await vinculo(NCM_AMBIGUO, "200002");
  await h.sql`insert into tabelas.vinculo_nbs_classificacao (versao_id, nbs, classificacao_codigo) values (${id}, ${NBS_UNICO}, '200034')`;
  return id;
};

// Uma Versão nova que passa a ser a vigente (as anteriores ficam como estavam).
let sequencia = 1;
const novaVigente = async () => {
  const id = await inserirVersao(sequencia++, false);
  await h.sql`update tabelas.versao set vigente = (id = ${id})`;
  return id;
};

// O Item "antigo" existe antes de qualquer Versão das tabelas: nasce sem Classificação e serve ao "pedir".
let antigo: { conta: ContaDeTeste; empresa: EmpresaAtendida; item: Item };

const enviar = (conta: ContaDeTeste, metodo: string, caminho: string, corpo?: unknown) =>
  conta.requisitar(caminho, {
    method: metodo,
    ...(corpo !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  });
const problema = async (r: Response) => (await r.json()) as Problema;

let cnpjs = 500;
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
  return { conta, empresa: (await r.json()) as EmpresaAtendida };
};
const criarItem = async (
  conta: ContaDeTeste,
  empresaId: string,
  extra: Record<string, unknown> = {},
) => {
  const r = await enviar(conta, "POST", `/empresas-atendidas/${empresaId}/itens`, {
    descricao: "Caixa de papelão",
    tipo: "mercadoria",
    codigo: NCM_UNICO,
    unidade: "un",
    ...extra,
  });
  expect(r.status).toBe(201);
  return (await r.json()) as Item;
};
const caminho = (empresaId: string, itemId: string, sufixo = "") =>
  `/empresas-atendidas/${empresaId}/itens/${itemId}/classificacao${sufixo}`;
const obter = async (conta: ContaDeTeste, empresaId: string, itemId: string) => {
  const r = await conta.requisitar(caminho(empresaId, itemId));
  expect(r.status).toBe(200);
  return (await r.json()) as Classificacao;
};
const ato = (
  conta: ContaDeTeste,
  empresaId: string,
  itemId: string,
  acao: string,
  corpo?: unknown,
) => enviar(conta, "POST", caminho(empresaId, itemId, `/${acao}`), corpo);
const itemDe = async (conta: ContaDeTeste, empresaId: string, itemId: string) =>
  (await (
    await conta.requisitar(`/empresas-atendidas/${empresaId}/itens/${itemId}`)
  ).json()) as Item;
const planoDe = async (conta: ContaDeTeste) =>
  (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;
const chamadasIa = async (contaId: string) =>
  (
    await h.sql<{ n: number }[]>`
      select count(*)::int as n from sugestao_ia.chamada where conta_id = ${contaId}
    `
  )[0]?.n ?? 0;

beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
  const { conta, empresa } = await contaComEmpresa();
  antigo = { conta, empresa, item: await criarItem(conta, empresa.id) };
  versao1 = await inserirVersao(0, true);
});
afterAll(() => h.encerrar());

describe("Classificação pela regra", () => {
  it("nasce sugerida, com origem regra, a Versão das tabelas e a base legal", async () => {
    const { conta, empresa } = await contaComEmpresa();

    const item = await criarItem(conta, empresa.id);

    expect(item.estado).toBe("sugerida");
    expect(item.classificacao).toEqual({
      estado: "sugerida",
      aRevisar: null,
      origem: "regra",
      codigos: { ncmNbs: NCM_UNICO, cst: "200", cClassTrib: "200034" },
      versao: { id: versao1, rotulo: "Versão 00", dataPublicacao: "2026-11-01" },
      comDecisao: false,
    });
    const c = await obter(conta, empresa.id, item.id);
    // Sem o artigo no corpus, a citação diz que não há trecho (nulo), em vez de repetir o rótulo.
    expect(c.baseLegal).toEqual({
      texto: "LC 214/2025, art. 125",
      cClassTrib: "200034",
      trecho: null,
    });
    expect(c.vinculada).toBe(true);
    expect(c.confirmadaPor).toBeNull();
    expect(c.historico).toEqual([
      expect.objectContaining({
        acao: "sugerida",
        conta: "Regra da tabela",
        versao: expect.objectContaining({ id: versao1 }),
      }),
    ]);
  });

  it("cita o caput do artigo do corpus legal na Classificação por regra (#114)", async () => {
    await h.sql`insert into corpus.documento (id, titulo, tipo, norma, url_fonte, capturado_em, hash_conteudo, texto_normalizado)
      values ('doc-lc214-teste', 'LC 214/2025', 'lei', 'LC 214/2025', 'https://exemplo', now(), 'h', '')
      on conflict do nothing`;
    await h.sql`insert into corpus.trecho (id, documento_id, ordem, referencia, referencia_rotulo, texto) values
      ('t-125', 'doc-lc214-teste', 1, ${JSON.stringify({ norma: "LC 214/2025", artigo: 125 })}::jsonb, 'LC 214/2025, art. 125º',
       ${"Ficam reduzidas a zero as alíquotas do IBS e da CBS\n incidentes sobre as vendas ."}),
      ('t-125-p1', 'doc-lc214-teste', 2, ${JSON.stringify({ norma: "LC 214/2025", artigo: 125, paragrafo: 1 })}::jsonb, 'LC 214/2025, art. 125º, § 1º', 'Parágrafo.')
      on conflict do nothing`;
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const c = await obter(conta, empresa.id, item.id);

    expect(c.baseLegal.trecho).toEqual({
      referencia: "LC 214/2025, art. 125",
      texto: "Ficam reduzidas a zero as alíquotas do IBS e da CBS incidentes sobre as vendas.",
    });
  });

  it("classifica serviço pelo NBS", async () => {
    const { conta, empresa } = await contaComEmpresa();

    const item = await criarItem(conta, empresa.id, { tipo: "servico", codigo: NBS_UNICO });

    expect(item.classificacao?.codigos).toEqual({
      ncmNbs: NBS_UNICO,
      cst: "200",
      cClassTrib: "200034",
    });
  });

  it("não sugere quando a tabela tem mais de um cClassTrib, nenhum ou o Item não tem código", async () => {
    const { conta, empresa } = await contaComEmpresa();

    for (const codigo of [NCM_AMBIGUO, NCM_SEM_VINCULO, null]) {
      const item = await criarItem(conta, empresa.id, { codigo });
      expect(item.estado).toBe("sem-classificacao");
      expect(item.classificacao).toBeNull();
    }
  });

  it("pedir sem NCM ou NBS recusa com explicação", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const semCodigo = await criarItem(conta, empresa.id, { codigo: null });

    const r = await enviar(conta, "POST", caminho(empresa.id, semCodigo.id));

    expect(r.status).toBe(409);
    expect((await problema(r)).codigo).toBe("item_sem_codigo");
  });

  it("pedir classifica o Item que ficou sem Classificação, uma única vez", async () => {
    const { conta, empresa, item } = antigo;
    expect(item.estado).toBe("sem-classificacao");

    const r = await enviar(conta, "POST", caminho(empresa.id, item.id));

    expect(r.status).toBe(201);
    expect(((await r.json()) as Classificacao).estado).toBe("sugerida");
    const de_novo = await enviar(conta, "POST", caminho(empresa.id, item.id));
    expect(de_novo.status).toBe(409);
    expect((await problema(de_novo)).codigo).toBe("item_ja_classificado");
  });

  it("consome uma Classificação do Plano por sugestão, e só pelas sugestões", async () => {
    const { conta, empresa } = await contaComEmpresa(false);
    const antes = (await planoDe(conta)).uso.classificacoes.usadas;

    const item = await criarItem(conta, empresa.id);
    await criarItem(conta, empresa.id, { codigo: NCM_AMBIGUO });
    await ato(conta, empresa.id, item.id, "confirmar");

    expect((await planoDe(conta)).uso.classificacoes.usadas).toBe(antes + 1);
  });

  it("no limite do Plano o Item é criado sem Classificação e pedir responde 402", async () => {
    const { conta, empresa } = await contaComEmpresa(false);
    for (let i = 0; i < 20; i++) await criarItem(conta, empresa.id, { descricao: `Item ${i}` });

    const extra = await criarItem(conta, empresa.id, { descricao: "Item 21" });
    const r = await enviar(conta, "POST", caminho(empresa.id, extra.id));

    expect(extra.estado).toBe("sem-classificacao");
    expect(r.status).toBe(402);
    expect((await problema(r)).codigo).toBe("limite_do_plano_atingido");
  });
});

describe("Classificação com IA", () => {
  const registroIa = async (itemId: string) =>
    (
      await h.sql<
        {
          origem: string;
          modelo_ia: string | null;
          versao_prompt: string | null;
          versao_id: string;
          a_revisar_motivo: string | null;
        }[]
      >`
        select origem, modelo_ia, versao_prompt, versao_id::text, a_revisar_motivo
        from classificacao.registro where item_id = ${itemId} order by id desc limit 1
      `
    )[0];

  it("pedir com NCM ambíguo gera sugestão por IA e consome o Plano", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const antes = (await planoDe(conta)).uso.classificacoes.usadas;
    const ambiguo = await criarItem(conta, empresa.id, { codigo: NCM_AMBIGUO });

    const r = await enviar(conta, "POST", caminho(empresa.id, ambiguo.id));
    const c = (await r.json()) as Classificacao;

    expect(r.status).toBe(201);
    expect(c.origem).toBe("ia");
    expect(c.estado).toBe("sugerida");
    expect(c.justificativa).toEqual(expect.any(String));
    expect(c.modelo).toEqual(expect.stringContaining("simulado"));
    expect(c.versaoPrompt).toBe(VERSAO_PROMPT);
    expect((await planoDe(conta)).uso.classificacoes.usadas).toBe(antes + 1);
    const linha = await registroIa(ambiguo.id);
    expect(linha?.origem).toBe("ia");
    expect(linha?.modelo_ia).toEqual(expect.stringContaining("simulado"));
    expect(linha?.versao_prompt).toBe(VERSAO_PROMPT);
    expect(linha?.versao_id).toBe(versao1);
    expect(c.historico[0]?.conta).toBe("IA");
  });

  it("validação da IA marca a revisar quando a base legal não está no contexto", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const ambiguo = await criarItem(conta, empresa.id, {
      codigo: NCM_AMBIGUO,
      descricao: "Refrigerante",
    });

    const r = await enviar(conta, "POST", caminho(empresa.id, ambiguo.id));
    const c = (await r.json()) as Classificacao;
    const item = await itemDe(conta, empresa.id, ambiguo.id);

    expect(r.status).toBe(201);
    expect(c.aRevisar).not.toBeNull();
    expect(item.estado).toBe("a-revisar");
    expect((await registroIa(ambiguo.id))?.a_revisar_motivo).toEqual(expect.any(String));
  });

  it("orçamento de IA estourado deixa o Item sem Classificação e responde 402", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const ambiguo = await criarItem(conta, empresa.id, {
      codigo: NCM_AMBIGUO,
      descricao: "Suco sem resposta única na tabela",
    });
    const periodo = inicioDoMes(new Date());
    await h.sql`
      insert into sugestao_ia.orcamento_mensal (conta_id, periodo, custo_usd)
      values (${conta.id}, ${periodo}, ${String(ORCAMENTO_IA_USD_MENSAL.pro)})
      on conflict (conta_id, periodo) do update set custo_usd = ${String(ORCAMENTO_IA_USD_MENSAL.pro)}
    `;

    const r = await enviar(conta, "POST", caminho(empresa.id, ambiguo.id));

    expect(r.status).toBe(402);
    expect((await problema(r)).codigo).toBe("orcamento_de_ia_atingido");
    expect((await itemDe(conta, empresa.id, ambiguo.id)).estado).toBe("sem-classificacao");
    expect(await registroIa(ambiguo.id)).toBeUndefined();
  });
});

describe("Itens importados de planilha", () => {
  const importar = async (conta: ContaDeTeste, empresaId: string, linhas: string[][]) => {
    const f = new FormData();
    f.set(
      "arquivo",
      new File(
        [[["Descrição", "NCM", "Unidade"], ...linhas].map((l) => l.join(";")).join("\n")],
        "itens.csv",
        {
          type: "text/csv",
        },
      ),
    );
    for (const [k, v] of Object.entries({
      colunaDescricao: "0",
      colunaCodigo: "1",
      colunaUnidade: "2",
    }))
      f.set(k, v);
    const r = await conta.requisitar(`/empresas-atendidas/${empresaId}/importacoes`, {
      method: "POST",
      body: f,
    });
    expect(r.status).toBe(201);
  };
  const listarTodos = async (conta: ContaDeTeste, empresaId: string) =>
    (
      (await (
        await conta.requisitar(`/empresas-atendidas/${empresaId}/itens?tamanhoPagina=100`)
      ).json()) as { itens: Item[] }
    ).itens;

  it("recebem a sugestão da regra como os cadastrados um a um, e só quando a tabela responde", async () => {
    const { conta, empresa } = await contaComEmpresa();

    await importar(conta, empresa.id, [
      ["Caixa", NCM_UNICO, "UN"],
      ["Bebida", NCM_AMBIGUO, "UN"],
      ["Sem código", "", "UN"],
    ]);

    const itens = await listarTodos(conta, empresa.id);
    expect(itens.map((i) => [i.descricao, i.estado]).sort()).toEqual([
      ["Bebida", "sem-classificacao"],
      ["Caixa", "sugerida"],
      ["Sem código", "sem-classificacao"],
    ]);
    const caixa = itens.find((i) => i.descricao === "Caixa") as Item;
    expect(caixa.classificacao?.origem).toBe("regra");
    expect((await obter(conta, empresa.id, caixa.id)).historico).toHaveLength(1);
  });

  it("não chama a IA na importação quando a tabela não tem resposta única", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const antes = await chamadasIa(conta.id);

    await importar(conta, empresa.id, [["Bebida ambígua", NCM_AMBIGUO, "UN"]]);

    const itens = await listarTodos(conta, empresa.id);
    expect(itens.find((i) => i.descricao === "Bebida ambígua")?.estado).toBe("sem-classificacao");
    expect(await chamadasIa(conta.id)).toBe(antes);
  });

  it("consomem o limite do Plano, e o que passa dele entra sem Classificação sem falhar a importação", async () => {
    const { conta, empresa } = await contaComEmpresa(false);
    const linhas = Array.from({ length: 23 }, (_, i) => [`Item ${i}`, NCM_UNICO, "UN"]);

    await importar(conta, empresa.id, linhas);

    const itens = await listarTodos(conta, empresa.id);
    expect(itens).toHaveLength(23);
    expect(itens.filter((i) => i.estado === "sugerida")).toHaveLength(20);
    expect((await planoDe(conta)).uso.classificacoes.usadas).toBe(20);
  });
});

describe("confirmar, corrigir e reabrir", () => {
  it("confirmar registra a Conta e a data, e confirmar de novo é recusado", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const r = await ato(conta, empresa.id, item.id, "confirmar");

    expect(r.status).toBe(200);
    const c = (await r.json()) as Classificacao;
    expect(c.estado).toBe("confirmada");
    expect(c.confirmadaPor).toBe(conta.email);
    expect(c.confirmadaEm).toEqual(expect.any(String));
    expect(c.comDecisao).toBe(true);
    expect(c.historico.map((e) => [e.acao, e.conta])).toEqual([
      ["sugerida", "Regra da tabela"],
      ["confirmada", conta.email],
    ]);
    expect((await itemDe(conta, empresa.id, item.id)).estado).toBe("confirmada");
    const de_novo = await ato(conta, empresa.id, item.id, "confirmar");
    expect(de_novo.status).toBe(409);
    expect((await problema(de_novo)).codigo).toBe("transicao_invalida_da_classificacao");
  });

  it("corrigir antes de confirmar troca o cClassTrib, com o CST da tabela, e fica no histórico", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const r = await ato(conta, empresa.id, item.id, "corrigir", { cClassTrib: "200099" });

    expect(r.status).toBe(200);
    const c = (await r.json()) as Classificacao;
    expect(c.estado).toBe("sugerida");
    expect(c.codigos).toEqual({ ncmNbs: NCM_UNICO, cst: "410", cClassTrib: "200099" });
    expect(c.baseLegal.texto).toBe("LC 214/2025, art. 99");
    expect(c.vinculada).toBe(false);
    expect(c.historico.map((e) => e.acao)).toEqual(["sugerida", "corrigida"]);
    expect(c.historico[0]?.codigos.cClassTrib).toBe("200034");
  });

  it("recusa cClassTrib inexistente (422), malformado (400) e correção da confirmada (409)", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const inexistente = await ato(conta, empresa.id, item.id, "corrigir", { cClassTrib: "999999" });
    const malformado = await ato(conta, empresa.id, item.id, "corrigir", { cClassTrib: "12" });
    await ato(conta, empresa.id, item.id, "confirmar");
    const confirmada = await ato(conta, empresa.id, item.id, "corrigir", { cClassTrib: "200099" });

    expect(inexistente.status).toBe(422);
    expect((await problema(inexistente)).codigo).toBe("c_class_trib_inexistente");
    expect(malformado.status).toBe(400);
    expect(confirmada.status).toBe(409);
  });

  it("reabrir volta a confirmada para sugerida e gera registro novo; reabrir a sugerida é recusado", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    expect((await ato(conta, empresa.id, item.id, "reabrir")).status).toBe(409);
    await ato(conta, empresa.id, item.id, "confirmar");

    const r = await ato(conta, empresa.id, item.id, "reabrir");

    expect(r.status).toBe(200);
    const c = (await r.json()) as Classificacao;
    expect(c.estado).toBe("sugerida");
    expect(c.confirmadaPor).toBeNull();
    expect(c.historico.map((e) => e.acao)).toEqual(["sugerida", "confirmada", "reaberta"]);
  });

  it("não deixa duas confirmações simultâneas gerarem dois registros", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const respostas = await Promise.all([
      ato(conta, empresa.id, item.id, "confirmar"),
      ato(conta, empresa.id, item.id, "confirmar"),
    ]);

    expect(respostas.map((r) => r.status).sort()).toEqual([200, 409]);
    const c = await obter(conta, empresa.id, item.id);
    expect(c.historico.filter((e) => e.acao === "confirmada")).toHaveLength(1);
  });

  it("Empresa atendida arquivada é só leitura para a Classificação", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}`, { arquivada: true });

    const r = await ato(conta, empresa.id, item.id, "confirmar");

    expect(r.status).toBe(409);
    expect((await problema(r)).codigo).toBe("empresa_atendida_arquivada");
    expect((await obter(conta, empresa.id, item.id)).estado).toBe("sugerida");
  });
});

describe("estado na lista de Itens", () => {
  it("filtra, ordena e conta por estado, na Empresa e na Conta", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const confirmada = await criarItem(conta, empresa.id, { descricao: "C confirmada" });
    await ato(conta, empresa.id, confirmada.id, "confirmar");
    await criarItem(conta, empresa.id, { descricao: "B sugerida" });
    const aRevisar = await criarItem(conta, empresa.id, { descricao: "D a revisar" });
    await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}/itens/${aRevisar.id}`, {
      codigo: NCM_AMBIGUO,
    });
    await criarItem(conta, empresa.id, { descricao: "A sem", codigo: null });
    const listar = async (consulta: string) =>
      (await (
        await conta.requisitar(`/empresas-atendidas/${empresa.id}/itens${consulta}`)
      ).json()) as { itens: Item[]; contagens: ContagemDeItens };

    const todos = await listar("");
    const sem = await listar("?estado=sem-classificacao");
    const sugeridas = await listar("?estado=sugerida");
    const revisar = await listar("?estado=a-revisar");
    const feitas = await listar("?estado=confirmada");
    const porEstado = await listar("?ordem=estado");
    const porEstadoInverso = await listar("?ordem=-estado");

    expect(todos.contagens).toEqual({
      todos: 4,
      semClassificacao: 1,
      sugeridas: 2,
      aRevisar: 1,
      confirmadas: 1,
    });
    expect(sem.itens.map((i) => i.descricao)).toEqual(["A sem"]);
    expect(sugeridas.itens.map((i) => i.descricao)).toEqual(["B sugerida", "D a revisar"]);
    expect(revisar.itens.map((i) => i.descricao)).toEqual(["D a revisar"]);
    expect(feitas.itens.map((i) => i.descricao)).toEqual(["C confirmada"]);
    expect(sugeridas.contagens).toEqual(todos.contagens);
    expect(porEstado.itens.map((i) => i.estado)).toEqual([
      "sem-classificacao",
      "sugerida",
      "a-revisar",
      "confirmada",
    ]);
    expect(porEstadoInverso.itens.map((i) => i.estado)).toEqual([
      "confirmada",
      "a-revisar",
      "sugerida",
      "sem-classificacao",
    ]);
    const daConta = (await (await conta.requisitar("/itens/contagens")).json()) as {
      empresas: { empresaId: string; contagens: ContagemDeItens }[];
    };
    expect(daConta.empresas[0]?.contagens).toEqual(todos.contagens);
  });
});

describe("mudar o NCM ou NBS do Item", () => {
  it("sugerida: resposta única nova substitui a sugestão e o histórico cresce", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}/itens/${item.id}`, {
      codigo: NCM_UNICO_2,
    });

    const c = await obter(conta, empresa.id, item.id);
    expect(c.codigos).toEqual({ ncmNbs: NCM_UNICO_2, cst: "010", cClassTrib: "200001" });
    expect(c.historico.map((e) => e.acao)).toEqual(["sugerida", "sugerida"]);
  });

  it("sugerida: sem resposta única a sugestão fica marcada a revisar, e confirmar tira a marca", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}/itens/${item.id}`, {
      codigo: NCM_AMBIGUO,
    });

    const marcada = await itemDe(conta, empresa.id, item.id);
    expect(marcada.estado).toBe("a-revisar");
    expect(marcada.classificacao?.aRevisar?.motivo).toContain("mudou");
    await ato(conta, empresa.id, item.id, "confirmar");
    expect((await itemDe(conta, empresa.id, item.id)).classificacao?.aRevisar).toBeNull();
  });

  it("confirmada: bloqueia a mudança até reabrir", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await ato(conta, empresa.id, item.id, "confirmar");

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}/itens/${item.id}`, {
      codigo: NCM_UNICO_2,
    });

    expect(r.status).toBe(409);
    expect((await problema(r)).codigo).toBe("classificacao_confirmada_bloqueia_codigo");
    expect((await itemDe(conta, empresa.id, item.id)).codigo).toBe(NCM_UNICO);
    await ato(conta, empresa.id, item.id, "reabrir");
    const depois = await enviar(
      conta,
      "PATCH",
      `/empresas-atendidas/${empresa.id}/itens/${item.id}`,
      { codigo: NCM_UNICO_2 },
    );
    expect(depois.status).toBe(200);
  });

  it("editar só a descrição não mexe na Classificação", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await ato(conta, empresa.id, item.id, "confirmar");

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}/itens/${item.id}`, {
      descricao: "Outro nome",
    });

    expect(r.status).toBe(200);
    expect(((await r.json()) as Item).estado).toBe("confirmada");
  });
});

describe("excluir Item com Classificação", () => {
  const registros = async (itemId: string) =>
    (
      await h.sql<
        { n: number }[]
      >`select count(*)::int as n from classificacao.registro where item_id = ${itemId}`
    )[0]?.n;
  const excluir = (conta: ContaDeTeste, empresaId: string, itemId: string) =>
    enviar(conta, "DELETE", `/empresas-atendidas/${empresaId}/itens/${itemId}`);

  it("com Classificação confirmada: 409 explicativo, e o Item e o histórico ficam", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await ato(conta, empresa.id, item.id, "confirmar");

    const r = await excluir(conta, empresa.id, item.id);

    expect(r.status).toBe(409);
    const p = await problema(r);
    expect(p.codigo).toBe("item_com_classificacao");
    expect(p.title).toContain("histórico não se apaga");
    expect((await itemDe(conta, empresa.id, item.id)).estado).toBe("confirmada");
    expect(await registros(item.id)).toBe(2);
  });

  it("depois de reabrir o histórico de decisões continua e a exclusão segue bloqueada", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await ato(conta, empresa.id, item.id, "confirmar");
    await ato(conta, empresa.id, item.id, "reabrir");

    expect((await excluir(conta, empresa.id, item.id)).status).toBe(409);
    expect(await registros(item.id)).toBe(3);
  });

  it("com só a sugestão automática, nenhuma Conta decidiu: exclui e a sugestão sai junto", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);

    const r = await excluir(conta, empresa.id, item.id);

    expect(r.status).toBe(204);
    expect(await registros(item.id)).toBe(0);
  });

  it("sem Classificação exclui como antes", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id, { codigo: null });

    expect((await excluir(conta, empresa.id, item.id)).status).toBe(204);
  });
});

describe("revisão diante de nova Versão das tabelas", () => {
  it("manter confirmada registra a revisão na Versão vigente, sem mudar o estado", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await ato(conta, empresa.id, item.id, "confirmar");
    const semNova = await ato(conta, empresa.id, item.id, "revisar");
    expect(semNova.status).toBe(409);

    versao2 = await novaVigente();
    const r = await ato(conta, empresa.id, item.id, "revisar");

    expect(r.status).toBe(200);
    const c = (await r.json()) as Classificacao;
    expect(c.estado).toBe("confirmada");
    expect(c.versao.id).toBe(versao2);
    expect(c.historico.map((e) => [e.acao, e.versao.id])).toEqual([
      ["sugerida", versao1],
      ["confirmada", versao1],
      ["revisada", versao2],
    ]);
    expect(c.confirmadaPor).toBe(conta.email);
    expect((await ato(conta, empresa.id, item.id, "revisar")).status).toBe(409);
  });

  it("nova sugestão usa a Versão vigente, e cada registro guarda a sua", async () => {
    const { conta, empresa } = await contaComEmpresa();

    const item = await criarItem(conta, empresa.id, { codigo: NCM_UNICO_2 });

    expect(item.classificacao?.versao.id).toBe(versao2);
  });
});

const novaEmpresaDe = async (dona: ContaDeTeste) => {
  await enviar(dono, "POST", `/admin/contas/${dona.id}/plano`, { plano: "pro", motivo: "Teste" });
  const r = await enviar(dona, "POST", "/empresas-atendidas", {
    cnpj: gerarCnpj(cnpjs++),
    razaoSocial: "Empresa Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Campinas",
    uf: "SP",
    regime: "Lucro Presumido",
  });
  return (await r.json()) as EmpresaAtendida;
};

verificarIsolamentoEntreContas(() => h, {
  nome: "Classificação, leitura",
  criar: async (dona) => {
    const empresa = await novaEmpresaDe(dona);
    const item = await criarItem(dona, empresa.id);
    return caminho(empresa.id, item.id);
  },
  acessos: [{ metodo: "GET" }],
});

describe("isolamento entre Contas: atos da Classificação", () => {
  it.each([
    ["pedir", "", undefined],
    ["confirmar", "/confirmar", undefined],
    ["reabrir", "/reabrir", undefined],
    ["corrigir", "/corrigir", { cClassTrib: "200099" }],
    ["revisar", "/revisar", undefined],
  ])("a outra Conta recebe 404 em %s e o estado da dona não muda", async (_, sufixo, corpo) => {
    const dona = await h.criarConta();
    const intrusa = await h.criarConta();
    const empresa = await novaEmpresaDe(dona);
    const item = await criarItem(dona, empresa.id);
    const antes = await obter(dona, empresa.id, item.id);

    const r = await enviar(intrusa, "POST", caminho(empresa.id, item.id, sufixo), corpo);
    const sem = await h.requisitar(caminho(empresa.id, item.id, sufixo), { method: "POST" });

    expect(r.status).toBe(404);
    expect(sem.status).toBe(401);
    expect(await obter(dona, empresa.id, item.id)).toEqual(antes);
  });
});
