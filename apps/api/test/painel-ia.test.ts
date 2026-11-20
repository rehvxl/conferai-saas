import type {
  DetalheUsoIaDaConta,
  ListaContasUsoIaDoAdmin,
  Problema,
  ResumoUsoIaDoAdmin,
} from "@conferai/contratos";
import type { extrairTabelas } from "@conferai/motor/oraculo/extracao";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inicioDoMes } from "../src/periodo.ts";
import { ORCAMENTO_IA_USD_MENSAL } from "../src/sugestao-ia/configuracao.ts";
import { gravarVersaoDeConsulta } from "../src/tabelas/carregar-inicial.ts";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";

const problema = async (r: Response) => (await r.json()) as Problema;

const retratoMotorMinimo = {
  versaoBanco: "V0000",
  classificacoes: [],
  aliquotasAdValorem: [],
} as unknown as ReturnType<typeof extrairTabelas>;

const COD_NCM = "0101.21.00";
const CCLASS = "000001";

let h: Harness;
let dono: ContaDeTeste;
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
      commitOrigem: "painel",
      chaveOrigem: "teste:painel",
    },
  );
  versaoId = r.versaoId;
};

const empresaDa = async (conta: ContaDeTeste) => {
  const r = await conta.requisitar("/empresas-atendidas", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      cnpj: gerarCnpj(88),
      razaoSocial: "Painel IA Ltda",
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

const sugerir = (conta: ContaDeTeste, empresaId: string) =>
  conta.requisitar("/sugestoes-ia/classificacao", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      empresaAtendidaId: empresaId,
      versaoTabelasId: versaoId,
      item: { descricao: `Item painel ${Math.random()}`, ncm: COD_NCM, unidade: "UN" },
    }),
  });

beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
  await gravarVersaoMinima();
});
afterAll(() => h.encerrar());

describe("painel de uso e custo de IA (AD2)", () => {
  it("agrega o mês com duas Contas", async () => {
    const a = await h.criarConta();
    const b = await h.criarConta();
    const empA = await empresaDa(a);
    const empB = await empresaDa(b);
    expect((await sugerir(a, empA.id)).status).toBe(200);
    expect((await sugerir(b, empB.id)).status).toBe(200);

    const resumo = (await (
      await dono.requisitar("/admin/uso/resumo")
    ).json()) as ResumoUsoIaDoAdmin;
    expect(resumo.totalChamadasIa).toBeGreaterThanOrEqual(2);
    expect(Number(resumo.custoEstimadoUsd)).toBeGreaterThan(0);
    expect(resumo.contasPorPlano.gratuito).toBeGreaterThanOrEqual(2);

    const lista = (await (
      await dono.requisitar("/admin/uso/contas?ordem=custo")
    ).json()) as ListaContasUsoIaDoAdmin;
    const linhaA = lista.linhas.find((l) => l.id === a.id);
    const linhaB = lista.linhas.find((l) => l.id === b.id);
    expect(linhaA?.usoDeIaNoMes).toBe(1);
    expect(linhaB?.usoDeIaNoMes).toBe(1);
  });

  it("ajuste de orçamento muda o limite efetivo e bloqueia ao estourar", async () => {
    const conta = await h.criarConta();
    const emp = await empresaDa(conta);
    const ajuste = await dono.requisitar(`/admin/uso/contas/${conta.id}/orcamento`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ limiteUsd: 0.001 }),
    });
    expect(ajuste.status).toBe(200);
    expect((await sugerir(conta, emp.id)).status).toBe(200);
    const bloqueio = await sugerir(conta, emp.id);
    expect(bloqueio.status).toBe(402);
    expect((await problema(bloqueio)).codigo).toBe("orcamento_de_ia_atingido");
  });

  it("voltar ao padrão do Plano restaura o limite padrão", async () => {
    const conta = await h.criarConta();
    const emp = await empresaDa(conta);
    const padrao = ORCAMENTO_IA_USD_MENSAL.gratuito;
    await dono.requisitar(`/admin/uso/contas/${conta.id}/orcamento`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ limiteUsd: 0.000_1 }),
    });
    await dono.requisitar(`/admin/uso/contas/${conta.id}/orcamento`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ limiteUsd: null }),
    });
    const periodo = inicioDoMes(new Date());
    await h.sql`
      update sugestao_ia.orcamento_mensal
      set custo_usd = ${String(padrao - 0.000_1)}
      where conta_id = ${conta.id} and periodo = ${periodo}
    `;
    const dentro = await sugerir(conta, emp.id);
    expect(dentro.status).toBe(200);
    const detalheRes = await dono.requisitar(`/admin/uso/contas/${conta.id}`);
    expect(detalheRes.status).toBe(200);
    const detalhe = (await detalheRes.json()) as DetalheUsoIaDaConta;
    expect(detalhe.orcamentoPersonalizado).toBe(false);
    expect(Number(detalhe.limiteDeGasto)).toBe(padrao);
    expect(detalhe.serieDiaria.length).toBeGreaterThan(0);
  });

  const rotas = [
    { metodo: "GET", caminho: "/admin/uso/resumo" },
    { metodo: "GET", caminho: "/admin/uso/contas" },
    { metodo: "GET", caminho: "/admin/uso/contas/qualquer" },
    {
      metodo: "PUT",
      caminho: "/admin/uso/contas/qualquer/orcamento",
      corpo: { limiteUsd: 1 },
    },
  ];

  it.each(rotas)("quem não é o dono recebe 404 em $caminho", async ({ metodo, caminho, corpo }) => {
    const contador = await h.criarConta();
    const resposta = await contador.requisitar(caminho, {
      method: metodo,
      ...(corpo && {
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      }),
    });
    expect(resposta.status).toBe(404);
    expect((await problema(resposta)).codigo).toBe("rota_nao_encontrada");
  });

  it("a exportação LGPD inclui orçamento personalizado", async () => {
    const conta = await h.criarConta();
    await dono.requisitar(`/admin/uso/contas/${conta.id}/orcamento`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ limiteUsd: 1.25 }),
    });
    const pendente = await conta.requisitar("/contas/eu/exportacao", { method: "POST" });
    expect(pendente.status).toBe(202);
    const { id } = (await pendente.json()) as { id: string };
    const portas = {} as never;
    const { processarProximoJob } = await import("../src/fila/executar.ts");
    const { criarLogger } = await import("../src/logs.ts");
    const log = criarLogger("silent");
    while (await processarProximoJob(h.sql, log, portas, "teste-painel-lgpd")) {
      /* fila */
    }
    const estado = await conta.requisitar(`/contas/eu/exportacao/${id}`);
    expect(estado.status).toBe(200);
    const zip = await (await conta.requisitar(`/contas/eu/exportacao/${id}/arquivo`)).arrayBuffer();
    const { readFileSync, writeFileSync, mkdtempSync } = await import("node:fs");
    const { execFileSync } = await import("node:child_process");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(join(tmpdir(), "lgpd-painel-"));
    writeFileSync(join(dir, "exp.zip"), Buffer.from(zip));
    execFileSync("unzip", ["-q", "exp.zip"], { cwd: dir });
    const sugestao = JSON.parse(readFileSync(join(dir, "sugestaoIa.json"), "utf8")) as {
      orcamentoPersonalizado: unknown[];
    };
    expect(sugestao.orcamentoPersonalizado.length).toBeGreaterThan(0);
  });
});
