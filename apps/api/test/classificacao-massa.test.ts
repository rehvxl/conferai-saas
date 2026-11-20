import type {
  ClassificacaoAvulsa,
  PlanoDaConta,
  TarefaClassificarTodos,
} from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarConfig } from "../src/config.ts";
import { processarProximoJob } from "../src/fila/executar.ts";
import { criarLogger } from "../src/logs.ts";
import { modulos } from "../src/modulos.ts";
import { inicioDoMes } from "../src/periodo.ts";
import type { Portas } from "../src/portas.ts";
import { ORCAMENTO_IA_USD_MENSAL } from "../src/sugestao-ia/configuracao.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";

const NCM_UNICO = "48191000";
const NCM_AMBIGUO = "22021000";

let h: Harness;
let dono: ContaDeTeste;
let intrusa: ContaDeTeste;

const enviar = (conta: ContaDeTeste, metodo: string, caminho: string, corpo?: unknown) =>
  conta.requisitar(caminho, {
    method: metodo,
    ...(corpo !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  });

const inserirVersao = async () => {
  await h.sql`update tabelas.versao set vigente = false where vigente`;
  const [v] = await h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (
      900, 'Versão massa', '2026-11-21', 'V0900', '1.7.2', 'teste', 'teste:massa', true, '{}'::jsonb
    ) returning id`;
  const id = v?.id ?? "";
  const cClassTrib = (codigo: string, cst: string) =>
    h.sql`insert into tabelas.classificacao_tributaria
      (versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota, fundamentacao_legal, inicio_vigencia)
      values (${id}, ${codigo}, ${`Classificação ${codigo}`}, ${`classificacao ${codigo}`}, ${cst}, 'Padrão', 'LC 214/2025, art. 125', '2026-01-01')`;
  await cClassTrib("200034", "200");
  await cClassTrib("200001", "010");
  await cClassTrib("200002", "011");
  const vinculo = (ncm: string, codigo: string) =>
    h.sql`insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo) values (${id}, ${ncm}, ${codigo})`;
  await vinculo(NCM_UNICO, "200034");
  await vinculo(NCM_AMBIGUO, "200001");
  await vinculo(NCM_AMBIGUO, "200002");
};

let cnpjs = 800;
const contaComEmpresa = async (pro = true) => {
  const conta = await h.criarConta();
  if (pro)
    await enviar(dono, "POST", `/admin/contas/${conta.id}/plano`, {
      plano: "pro",
      motivo: "Teste massa",
    });
  const r = await enviar(conta, "POST", "/empresas-atendidas", {
    cnpj: gerarCnpj(cnpjs++),
    razaoSocial: "Empresa Massa Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Campinas",
    uf: "SP",
    regime: "Lucro Presumido",
  });
  expect(r.status).toBe(201);
  return { conta, empresaId: ((await r.json()) as { id: string }).id };
};

const criarItem = async (
  conta: ContaDeTeste,
  empresaId: string,
  descricao: string,
  ncm: string | null,
) => {
  const r = await enviar(conta, "POST", `/empresas-atendidas/${empresaId}/itens`, {
    descricao,
    tipo: "mercadoria",
    codigo: ncm,
    unidade: "UN",
  });
  expect(r.status).toBe(201);
  return (await r.json()) as { id: string; estado: string };
};

const portasDeTeste = (): Portas => {
  const config = carregarConfig({
    DATABASE_URL: "postgres://localhost/test",
    BETTER_AUTH_SECRET: "x".repeat(32),
    ...process.env,
  });
  const log = criarLogger("silent");
  return Object.assign({}, ...modulos.map((m) => m.portas?.(config, { log }))) as Portas;
};

const processarJobs = async (quantidade: number) => {
  const log = criarLogger("silent");
  for (let i = 0; i < quantidade; i++) {
    const ok = await processarProximoJob(h.sql, log, portasDeTeste(), "teste-massa");
    if (!ok) break;
  }
};

const planoDe = async (conta: ContaDeTeste) =>
  (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;

describe("classificar todos e consulta avulsa", () => {
  beforeAll(async () => {
    h = await criarHarness();
    [dono, intrusa] = await Promise.all([h.criarConta(EMAIL_DO_DONO), h.criarConta()]);
    await inserirVersao();
  });
  afterAll(() => h.encerrar());

  it("classifica só Itens sem Classificação e idempotência do POST", async () => {
    const { conta, empresaId } = await contaComEmpresa();
    const unico = await criarItem(conta, empresaId, "Único", NCM_UNICO);
    const ambiguo = await criarItem(conta, empresaId, "Ambíguo", NCM_AMBIGUO);
    await enviar(conta, "POST", `/empresas-atendidas/${empresaId}/itens/${unico.id}/classificacao`);

    const r1 = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos`,
    );
    const r2 = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos`,
    );
    expect(r1.status).toBe(202);
    expect(r2.status).toBe(202);
    const id1 = ((await r1.json()) as { tarefaId: string }).tarefaId;
    expect(((await r2.json()) as { tarefaId: string }).tarefaId).toBe(id1);

    await processarJobs(3);
    const respostaTarefa = await enviar(
      conta,
      "GET",
      `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos/${id1}`,
    );
    expect(respostaTarefa.status).toBe(200);
    const tarefa = (await respostaTarefa.json()) as TarefaClassificarTodos;
    expect(tarefa.status).toBe("concluido");
    expect(tarefa.progresso.total).toBe(1);
    expect(tarefa.progresso.feitos).toBe(1);
    const depois = await enviar(
      conta,
      "GET",
      `/empresas-atendidas/${empresaId}/itens/${ambiguo.id}`,
    );
    expect(((await depois.json()) as { estado: string }).estado).not.toBe("sem-classificacao");
  });

  it("para por limite do Plano com contagem de pendentes", async () => {
    const { conta, empresaId } = await contaComEmpresa(false);
    const periodo = inicioDoMes(new Date());
    await h.sql`
      insert into planos.consumo (conta_id, periodo, recurso, usadas)
      values (${conta.id}, ${periodo}, 'classificacao', 19)
      on conflict (conta_id, periodo, recurso) do update set usadas = 19`;
    await criarItem(conta, empresaId, "P1", NCM_AMBIGUO);
    await criarItem(conta, empresaId, "P2", NCM_AMBIGUO);
    const iniciar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos`,
    );
    const tarefaId = ((await iniciar.json()) as { tarefaId: string }).tarefaId;
    await processarJobs(1);
    const tarefa = (await (
      await enviar(
        conta,
        "GET",
        `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos/${tarefaId}`,
      )
    ).json()) as TarefaClassificarTodos;
    expect(tarefa.parada?.motivo).toBe("limite_do_plano");
    expect(tarefa.progresso.feitos).toBe(1);
    expect(tarefa.progresso.pendentes).toBeGreaterThan(0);
  });

  it("consulta avulsa consome Plano e não grava histórico de Item", async () => {
    const { conta, empresaId } = await contaComEmpresa();
    const antes = (await planoDe(conta)).uso.classificacoes.usadas;

    const r = await enviar(conta, "POST", "/classificacoes/avulsa", {
      descricao: "Papelão avulso",
      tipo: "mercadoria",
      codigo: NCM_UNICO,
      unidade: "UN",
    });
    expect(r.status).toBe(200);
    const avulsa = (await r.json()) as ClassificacaoAvulsa;
    expect(avulsa.salva).toBe(false);
    expect(avulsa.origem).toBe("regra");
    expect((await planoDe(conta)).uso.classificacoes.usadas).toBe(antes + 1);

    const itens = await enviar(conta, "GET", `/empresas-atendidas/${empresaId}/itens`);
    expect(
      ((await itens.json()) as { paginacao: { totalItens: number } }).paginacao.totalItens,
    ).toBe(0);
    const [linha] = await h.sql<{ n: number }[]>`
      select count(*)::int as n from classificacao.registro where conta_id = ${conta.id}`;
    expect(linha?.n ?? 0).toBe(0);
  });

  it("parada por orçamento de IA registra pendentes", async () => {
    const { conta, empresaId } = await contaComEmpresa();
    await criarItem(conta, empresaId, "Amb 1", NCM_AMBIGUO);
    await criarItem(conta, empresaId, "Amb 2", NCM_AMBIGUO);
    const periodo = inicioDoMes(new Date());
    await h.sql`
      insert into sugestao_ia.orcamento_mensal (conta_id, periodo, custo_usd)
      values (${conta.id}, ${periodo}, ${String(ORCAMENTO_IA_USD_MENSAL.pro)}::numeric)
      on conflict (conta_id, periodo) do update set custo_usd = excluded.custo_usd`;
    const iniciar = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos`,
    );
    const tarefaId = ((await iniciar.json()) as { tarefaId: string }).tarefaId;
    await processarJobs(1);
    const tarefa = (await (
      await enviar(
        conta,
        "GET",
        `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos/${tarefaId}`,
      )
    ).json()) as TarefaClassificarTodos;
    expect(tarefa.parada?.motivo).toBe("orcamento_de_ia");
    expect(tarefa.progresso.pendentes).toBeGreaterThan(0);
  });

  it("isolamento: outra Conta recebe 404 e sem sessão 401", async () => {
    const emp = await enviar(dono, "POST", "/empresas-atendidas", {
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: "Tarefa isolada",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    });
    const empresaId = ((await emp.json()) as { id: string }).id;
    const { tarefaId } = (await (
      await enviar(
        dono,
        "POST",
        `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos`,
      )
    ).json()) as { tarefaId: string };
    const caminho = `/empresas-atendidas/${empresaId}/classificacoes/classificar-todos/${tarefaId}`;
    expect((await enviar(intrusa, "GET", caminho)).status).toBe(404);
    expect((await h.requisitar(caminho)).status).toBe(401);
    expect((await enviar(dono, "GET", caminho)).status).toBe(200);
  });
});
