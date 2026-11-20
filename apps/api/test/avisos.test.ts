import type { Aviso, EmpresaAtendida, Item, ListaDeAvisos, TipoDeAviso } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { enfileirarAvisosNovaVersao } from "../src/avisos/enfileirar.ts";
import { processarProximoJob } from "../src/fila/executar.ts";
import { criarLogger } from "../src/logs.ts";
import type { Portas } from "../src/portas.ts";
import { calcularDiffVersoes, persistirDiffVersao } from "../src/tabelas/diff.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { criarEmailFake } from "./harness/email-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";

const NCM = "48191000";

let h: Harness;
let dono: ContaDeTeste;
let versao1: string;
let versao2: string;

const inserirVersao = async (
  sequencia: number,
  vigente: boolean,
  vinculoClassificacao: string,
  descricaoClassificacao = "Classificação",
) => {
  const [v] = await h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (
      ${sequencia}, ${`Versão 0${sequencia}`}, '2026-11-01', ${`V00${sequencia}`}, '1.7.2', 'teste',
      ${`teste:avisos-${sequencia}`}, ${vigente}, '{}'::jsonb
    ) returning id`;
  const id = v?.id ?? "";
  await h.sql`insert into tabelas.ncm
    (versao_id, codigo, descricao, descricao_busca, inicio_vigencia, fundamentacao_legal_resumo)
    values (${id}, ${NCM}, 'Papel', 'papel', '2026-01-01', 'LC 214')`;
  await h.sql`insert into tabelas.classificacao_tributaria
    (versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota, fundamentacao_legal, inicio_vigencia)
    values (${id}, ${vinculoClassificacao}, ${descricaoClassificacao}, ${descricaoClassificacao.toLowerCase()}, '200', 'Padrão', 'LC 214', '2026-01-01')`;
  await h.sql`insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo)
    values (${id}, ${NCM}, ${vinculoClassificacao})`;
  return id;
};

const contaComEmpresa = async () => {
  const conta = await h.criarConta();
  await dono.requisitar(`/admin/contas/${conta.id}/plano`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ plano: "pro", motivo: "teste avisos" }),
  });
  const r = await conta.requisitar("/empresas-atendidas", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      cnpj: gerarCnpj(700),
      razaoSocial: "Teste Avisos Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    }),
  });
  expect(r.status).toBe(201);
  return { conta, empresa: (await r.json()) as EmpresaAtendida };
};

const criarItem = async (conta: ContaDeTeste, empresaId: string) => {
  const r = await conta.requisitar(`/empresas-atendidas/${empresaId}/itens`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      descricao: "Caixa",
      tipo: "mercadoria",
      codigo: NCM,
      unidade: "un",
    }),
  });
  expect(r.status).toBe(201);
  return (await r.json()) as Item;
};

const confirmarClassificacao = async (conta: ContaDeTeste, empresaId: string, itemId: string) => {
  const r = await conta.requisitar(
    `/empresas-atendidas/${empresaId}/itens/${itemId}/classificacao/confirmar`,
    { method: "POST" },
  );
  expect(r.status).toBe(200);
};

let log: ReturnType<typeof criarLogger>;
let portas: Portas;

const processarAvisos = async () => {
  const ok = await processarProximoJob(h.sql, log, portas, "teste-avisos");
  expect(ok).toBe(true);
};

const enfileirarEDiff = async () => {
  const resumo = await calcularDiffVersoes(h.sql, versao1, versao2);
  await persistirDiffVersao(h.sql, versao1, versao2, resumo);
  await enfileirarAvisosNovaVersao(h.sql, { versaoNovaId: versao2, versaoAnteriorId: versao1 });
};

describe("avisos de nova Versão das tabelas", () => {
  beforeAll(async () => {
    h = await criarHarness();
    log = criarLogger("error");
    portas = { email: criarEmailFake().porta };
    dono = await h.criarConta(EMAIL_DO_DONO);
    await h.sql`update tabelas.versao set vigente = false`;
    versao1 = await inserirVersao(0, true, "200034", "Classificação v1");
    versao2 = await inserirVersao(1, false, "200034", "Classificação v2 revisada");
  }, 120_000);

  afterAll(async () => {
    await h.encerrar();
  });

  it("cClassTrib alterado gera aviso para a Conta dona do Item confirmado", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await confirmarClassificacao(conta, empresa.id, item.id);

    await enfileirarEDiff();
    await processarAvisos();

    const linhasQtd = await h.sql<{ qtd: number }[]>`
      select count(*)::int as qtd from avisos.aviso where conta_id = ${conta.id}
    `;
    expect(linhasQtd[0]?.qtd).toBe(1);

    const respostaLista = await conta.requisitar("/avisos");
    expect(respostaLista.status).toBe(200);
    const lista = (await respostaLista.json()) as ListaDeAvisos;
    expect(lista.avisos).toHaveLength(1);
    expect(lista.avisos[0]?.tipo).toBe("nova_versao_afeta_itens");
    expect(lista.avisos[0]?.referencia.quantidadeItens).toBe(1);
    expect(lista.avisos[0]?.referencia.versaoId).toBe(versao2);

    const detalhe = await conta.requisitar(`/avisos/${lista.avisos[0]?.id}/itens-afetados`);
    expect(detalhe.status).toBe(200);
    const { itens } = (await detalhe.json()) as {
      itens: { itemId: string; mudancas: unknown[] }[];
    };
    expect(itens).toHaveLength(1);
    expect(itens[0]?.itemId).toBe(item.id);
    expect(itens[0]?.mudancas.some((m) => (m as { campo: string }).campo === "c_class_trib")).toBe(
      true,
    );
  });

  it("não gera aviso para outra Conta nem para Item só sugerido", async () => {
    const { conta: donaItem, empresa: empA } = await contaComEmpresa();
    const { conta: outra } = await contaComEmpresa();
    const confirmado = await criarItem(donaItem, empA.id);
    await confirmarClassificacao(donaItem, empA.id, confirmado.id);
    const sugerido = await criarItem(donaItem, empA.id);

    await enfileirarAvisosNovaVersao(h.sql, { versaoNovaId: versao2, versaoAnteriorId: versao1 });
    await processarAvisos();

    const listaDona = (await (await donaItem.requisitar("/avisos")).json()) as ListaDeAvisos;
    const idsAfetados = new Set<string>();
    for (const aviso of listaDona.avisos) {
      const r = await donaItem.requisitar(`/avisos/${aviso.id}/itens-afetados`);
      const { itens } = (await r.json()) as { itens: { itemId: string }[] };
      for (const i of itens) idsAfetados.add(i.itemId);
    }
    expect(idsAfetados.has(confirmado.id)).toBe(true);
    expect(idsAfetados.has(sugerido.id)).toBe(false);

    const listaOutra = (await (await outra.requisitar("/avisos")).json()) as ListaDeAvisos;
    const novaVersaoOutra = listaOutra.avisos.filter(
      (a: { referencia: { versaoId?: string } }) => a.referencia.versaoId === versao2,
    );
    expect(novaVersaoOutra).toHaveLength(0);
  });

  it("rodar o job duas vezes não duplica o aviso", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await confirmarClassificacao(conta, empresa.id, item.id);

    await enfileirarAvisosNovaVersao(h.sql, { versaoNovaId: versao2, versaoAnteriorId: versao1 });
    await processarAvisos();
    await enfileirarAvisosNovaVersao(h.sql, { versaoNovaId: versao2, versaoAnteriorId: versao1 });
    await processarAvisos();

    const lista = (await (
      await conta.requisitar("/avisos?tipo=nova_versao_afeta_itens")
    ).json()) as ListaDeAvisos;
    const destaVersao = lista.avisos.filter(
      (a: { referencia: { versaoId?: string }; tipo: TipoDeAviso }) =>
        a.referencia.versaoId === versao2,
    );
    expect(destaVersao).toHaveLength(1);
  });

  it("listar, contar não lidos e marcar como lido", async () => {
    const { conta, empresa } = await contaComEmpresa();
    const item = await criarItem(conta, empresa.id);
    await confirmarClassificacao(conta, empresa.id, item.id);
    await enfileirarAvisosNovaVersao(h.sql, { versaoNovaId: versao2, versaoAnteriorId: versao1 });
    await processarAvisos();

    const antes = (await (await conta.requisitar("/avisos/nao-lidos/contagem")).json()) as {
      total: number;
    };
    expect(antes.total).toBeGreaterThan(0);

    const naoLidos = (await (await conta.requisitar("/avisos?lidos=0")).json()) as ListaDeAvisos;
    expect(naoLidos.avisos.length).toBeGreaterThan(0);
    const alvo = naoLidos.avisos[0] as Aviso;

    const marcado = await conta.requisitar(`/avisos/${alvo.id}/marcar-lido`, { method: "POST" });
    expect(marcado.status).toBe(200);
    expect(((await marcado.json()) as Aviso).lido).toBe(true);

    await conta.requisitar("/avisos/marcar-todos-lidos", { method: "POST" });
    const depois = (await (await conta.requisitar("/avisos/nao-lidos/contagem")).json()) as {
      total: number;
    };
    expect(depois.total).toBe(0);
  });

  it("isolamento: aviso de outra Conta devolve 404", async () => {
    const [dona, intrusa] = await Promise.all([h.criarConta(), h.criarConta()]);
    const id = crypto.randomUUID();
    await h.sql`
      insert into avisos.aviso (id, conta_id, tipo, titulo, corpo, versao_id, referencia)
      values (
        ${id},
        ${dona.id},
        'nova_versao_afeta_itens',
        'Teste',
        'Corpo',
        ${versao2},
        ${JSON.stringify({ quantidadeItens: 1, quantidadeEmpresas: 1 })}::jsonb
      )
    `;
    expect((await intrusa.requisitar(`/avisos/${id}/marcar-lido`, { method: "POST" })).status).toBe(
      404,
    );
    expect((await dona.requisitar(`/avisos/${id}/marcar-lido`, { method: "POST" })).status).toBe(
      200,
    );
    expect((await h.requisitar(`/avisos/${id}/marcar-lido`, { method: "POST" })).status).toBe(401);
  });
});
