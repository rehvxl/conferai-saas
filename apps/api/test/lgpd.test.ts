import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExportacaoConta } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processarProximoJob } from "../src/fila/executar.ts";
import { criarLogger } from "../src/logs.ts";
import type { Portas } from "../src/portas.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import {
  type ContaDeTeste,
  criarHarness,
  EMAIL_DO_DONO,
  type Harness,
  SENHA_DE_TESTE,
} from "./harness/harness.ts";
import { eventoDeAssinatura } from "./harness/stripe-fake.ts";

let h: Harness;
let dono: ContaDeTeste;
const log = criarLogger("silent");

beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
});
afterAll(() => h.encerrar());

const json = (corpo: unknown) => ({
  method: "POST" as const,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(corpo),
});

const concederPro = (conta: ContaDeTeste) =>
  dono.requisitar(`/admin/contas/${conta.id}/plano`, json({ plano: "pro", motivo: "Teste LGPD" }));

const montarContaComDados = async () => {
  const conta = await h.criarConta();
  await concederPro(conta);
  const emp = await conta.requisitar(
    "/empresas-atendidas",
    json({
      cnpj: gerarCnpj(42_001),
      razaoSocial: "Lgpd Export Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    }),
  );
  expect(emp.status).toBe(201);
  const { id: empresaId } = (await emp.json()) as { id: string };
  const item = await conta.requisitar(
    `/empresas-atendidas/${empresaId}/itens`,
    json({
      descricao: "Parafuso",
      tipo: "mercadoria",
      codigo: "73181500",
      unidade: "un",
    }),
  );
  expect(item.status).toBe(201);
  const { id: itemId } = (await item.json()) as { id: string };
  await conta.requisitar(`/empresas-atendidas/${empresaId}/itens/${itemId}/classificacao/pedir`, {
    method: "POST",
  });
  return { conta, empresaId, itemId };
};

const processarJobs = async () => {
  const portas = {} as Portas;
  while (await processarProximoJob(h.sql, log, portas, "teste-lgpd")) {
    /* esvazia a fila */
  }
};

const linhasDaConta = async (contaId: string) => {
  const linhas = await h.sql<{ count: number }[]>`
    select count(*)::int as count from contas.conta where id = ${contaId}
  `;
  return linhas[0]?.count ?? 0;
};

const contagemPorContaId = async (contaId: string) => {
  const tabelas = await h.sql<{ schema: string; table: string }[]>`
    select table_schema as schema, table_name as table
    from information_schema.columns
    where column_name = 'conta_id'
      and table_schema not in ('pg_catalog', 'information_schema')
  `;
  const porTabela: Record<string, number> = {};
  for (const { schema, table } of tabelas) {
    const linhas = await h.sql.unsafe<{ count: number }[]>(
      `select count(*)::int as count from "${schema}"."${table}" where conta_id = $1`,
      [contaId],
    );
    const count = linhas[0]?.count ?? 0;
    porTabela[`${schema}.${table}`] = count;
  }
  return porTabela;
};

const extrairZip = (zip: Uint8Array) => {
  const pasta = mkdtempSync(join(tmpdir(), "lgpd-export-"));
  const arquivo = join(pasta, "exportacao.zip");
  writeFileSync(arquivo, zip);
  execFileSync("unzip", ["-o", arquivo, "-d", pasta]);
  return pasta;
};

describe("exportação LGPD", () => {
  it("gera ZIP com um JSON por módulo após o job", async () => {
    const { conta } = await montarContaComDados();
    const inicio = await conta.requisitar("/contas/eu/exportacao", { method: "POST" });
    expect(inicio.status).toBe(202);
    const pedido = (await inicio.json()) as ExportacaoConta;
    await processarJobs();
    const estado = await conta.requisitar(`/contas/eu/exportacao/${pedido.id}`);
    expect(estado.status).toBe(200);
    expect((await estado.json()) as ExportacaoConta).toMatchObject({
      status: "pronto",
      pronto: true,
    });
    const arquivo = await conta.requisitar(`/contas/eu/exportacao/${pedido.id}/arquivo`);
    expect(arquivo.status).toBe(200);
    expect(arquivo.headers.get("content-type")).toContain("zip");
    const pasta = extrairZip(new Uint8Array(await arquivo.arrayBuffer()));
    const catalogo = JSON.parse(readFileSync(join(pasta, "catalogo.json"), "utf8")) as {
      itens: unknown[];
    };
    expect(catalogo.itens.length).toBeGreaterThan(0);
    expect(readFileSync(join(pasta, "LEIA-ME.txt"), "utf8")).toContain("Conferai");
  });
});

describe("exclusão LGPD", () => {
  it("cancela Assinatura no Stripe, apaga todos os conta_id e não mexe em outra Conta", async () => {
    const vitima = await h.criarConta();
    const controle = await h.criarConta();
    await concederPro(vitima);
    await h.enviarWebhook(
      eventoDeAssinatura("created", {
        id: `evt_lgpd_del_${vitima.id}`,
        created: Math.floor(Date.now() / 1000),
        contaId: vitima.id,
        clienteId: `cus_${vitima.id}`,
        assinaturaId: `sub_${vitima.id}`,
        fimDoPeriodo: Math.floor(Date.now() / 1000) + 86_400,
      }),
    );
    expect((await controle.requisitar("/contas/eu")).status).toBe(200);
    expect(await linhasDaConta(controle.id)).toBe(1);
    const antesControle = await contagemPorContaId(controle.id);

    h.stripe.fora(false);
    const exclusao = await vitima.requisitar(
      "/contas/eu/exclusao",
      json({
        confirmacao: "excluir minha conta",
        senha: SENHA_DE_TESTE,
      }),
    );
    expect(exclusao.status).toBe(204);
    expect(h.stripe.cancelamentos).toContain(`sub_${vitima.id}`);
    await h.esperarEmail(vitima.email);

    const restosVitima = await contagemPorContaId(vitima.id);
    expect(Object.values(restosVitima).every((n) => n === 0)).toBe(true);
    expect(await linhasDaConta(vitima.id)).toBe(0);
    const restosControle = await contagemPorContaId(controle.id);
    expect(restosControle).toEqual(antesControle);
    expect(await linhasDaConta(controle.id)).toBe(1);
    expect((await vitima.requisitar("/contas/eu")).status).toBe(401);
  });

  it("falha a exclusão se o Stripe não cancelar", async () => {
    const conta = await h.criarConta();
    await concederPro(conta);
    const webhook = await h.enviarWebhook(
      eventoDeAssinatura("created", {
        id: `evt_lgpd_fail_${conta.id}`,
        created: Math.floor(Date.now() / 1000),
        contaId: conta.id,
        clienteId: `cus_${conta.id}`,
        assinaturaId: `sub_${conta.id}`,
        fimDoPeriodo: Math.floor(Date.now() / 1000) + 86_400,
      }),
    );
    expect(webhook.status).toBe(200);
    const linhas = await h.sql<{ n: number }[]>`
      select count(*)::int as n from assinaturas.assinatura where conta_id = ${conta.id}
    `;
    expect(linhas[0]?.n).toBe(1);
    h.stripe.fora(true);
    const r = await conta.requisitar(
      "/contas/eu/exclusao",
      json({ confirmacao: "excluir minha conta", senha: SENHA_DE_TESTE }),
    );
    expect(r.status).toBe(502);
    expect(await linhasDaConta(conta.id)).toBe(1);
  });
});
