import type {
  ContaDoAdmin,
  ListaDeContasDoAdmin,
  PlanoDaConta,
  Problema,
} from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registrarConsumoDeExemplo } from "./harness/consumo-de-exemplo.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";
import {
  assinarCorpo,
  type DadosDaAssinatura,
  eventoDeAssinatura,
  PRECO_PRO,
} from "./harness/stripe-fake.ts";

const DIA = 86_400;
let agora = new Date("2026-11-20T15:00:00Z");
const segundos = (d: Date = agora) => Math.floor(d.getTime() / 1000);
const empresasPorConta = new Map<string, number>();

let h: Harness;
let semStripe: Harness;
let dono: ContaDeTeste;
beforeAll(async () => {
  const opcoes = {
    agora: () => agora,
    contarEmpresas: async (id: string) => empresasPorConta.get(id) ?? 0,
  };
  h = await criarHarness({}, opcoes);
  semStripe = await criarHarness({}, { ...opcoes, semStripe: true });
  registrarConsumoDeExemplo(h);
  dono = await h.criarConta(EMAIL_DO_DONO);
});
afterAll(async () => {
  await h.encerrar();
  await semStripe.encerrar();
});

let sequencia = 0;
const post = (conta: ContaDeTeste, caminho: string) =>
  conta.requisitar(caminho, { method: "POST" });
const plano = async (conta: ContaDeTeste) =>
  (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;
const problema = async (r: Response) => (await r.json()) as Problema;

// Cada Conta tem o seu cliente e a sua Assinatura no Stripe; `created` cresce para os eventos não ficarem velhos.
const identidade = (conta: ContaDeTeste) => ({
  contaId: conta.id,
  clienteId: `cus_${conta.id}`,
  assinaturaId: `sub_${conta.id}`,
});
const evento = (
  conta: ContaDeTeste,
  tipo: "created" | "updated" | "deleted",
  dados: DadosDaAssinatura & { id?: string; created?: number } = {},
) =>
  eventoDeAssinatura(tipo, {
    ...identidade(conta),
    id: `evt_${++sequencia}`,
    created: segundos(),
    ...dados,
  });
const assinar = async (conta: ContaDeTeste, dias = 30, extra: DadosDaAssinatura = {}) =>
  h.enviarWebhook(evento(conta, "created", { fimDoPeriodo: segundos() + dias * DIA, ...extra }));
const ficarMais = (dias: number) => {
  agora = new Date(agora.getTime() + dias * DIA * 1000);
};

describe("checkout", () => {
  it("cria a sessão do Stripe para o Pro e devolve o endereço", async () => {
    const conta = await h.criarConta();

    const r = await post(conta, "/contas/eu/assinatura/checkout");

    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ url: `https://checkout.stripe.teste/${conta.id}` });
    expect(h.stripe.checkouts.at(-1)).toEqual({
      contaId: conta.id,
      email: conta.email,
      clienteId: undefined,
      precoId: PRECO_PRO,
      urlSucesso: "http://web.teste/conta/plano?checkout=sucesso",
      urlCancelamento: "http://web.teste/conta/plano?checkout=cancelado",
    });
    // Abrir o checkout não muda o Plano: só o webhook muda.
    expect(await plano(conta)).toMatchObject({
      plano: "gratuito",
      assinatura: { estado: "nenhuma" },
    });
  });

  it("exige sessão", async () => {
    expect((await h.requisitar("/contas/eu/assinatura/checkout", { method: "POST" })).status).toBe(
      401,
    );
    expect((await h.requisitar("/contas/eu/assinatura/portal", { method: "POST" })).status).toBe(
      401,
    );
  });

  it("recusa quem já tem Assinatura vigente", async () => {
    const conta = await h.criarConta();
    await assinar(conta);

    const r = await post(conta, "/contas/eu/assinatura/checkout");

    expect(r.status).toBe(409);
    expect((await problema(r)).codigo).toBe("conta_ja_tem_assinatura");
  });

  it("reaproveita o cliente do Stripe de uma Assinatura anterior", async () => {
    const conta = await h.criarConta();
    await assinar(conta);
    await h.enviarWebhook(evento(conta, "deleted", { status: "canceled" }));

    await post(conta, "/contas/eu/assinatura/checkout");

    expect(h.stripe.checkouts.at(-1)?.clienteId).toBe(`cus_${conta.id}`);
  });

  it("devolve 502 quando o Stripe falha, sem expor o motivo", async () => {
    const conta = await h.criarConta();
    h.stripe.fora(true);
    try {
      const r = await post(conta, "/contas/eu/assinatura/checkout");

      expect(r.status).toBe(502);
      expect((await problema(r)).codigo).toBe("stripe_indisponivel");
    } finally {
      h.stripe.fora(false);
    }
  });
});

describe("Stripe não configurado", () => {
  it("mantém a Assinatura indisponível, sem quebrar o Plano", async () => {
    const conta = await semStripe.criarConta();

    const p = (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;

    expect(p).toMatchObject({
      plano: "gratuito",
      assinatura: { disponivel: false, estado: "nenhuma" },
    });
    for (const caminho of ["checkout", "portal"]) {
      const r = await conta.requisitar(`/contas/eu/assinatura/${caminho}`, { method: "POST" });
      expect(r.status).toBe(503);
      expect((await problema(r)).codigo).toBe("assinatura_indisponivel");
    }
    expect(
      (await semStripe.enviarWebhook({ id: "evt_x", type: "x", created: 1, data: {} })).status,
    ).toBe(503);
  });

  it("com Stripe configurado a Assinatura está disponível", async () => {
    expect((await plano(await h.criarConta())).assinatura.disponivel).toBe(true);
  });
});

describe("webhook: assinatura ativa vira Pro", () => {
  it("dá o Plano Pro por Assinatura, com a próxima cobrança e os limites do Pro", async () => {
    const conta = await h.criarConta();

    const r = await assinar(conta, 30);

    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ recebido: true });
    const p = await plano(conta);
    expect(p).toMatchObject({
      plano: "pro",
      origem: "assinatura",
      concessao: null,
      assinatura: {
        disponivel: true,
        estado: "ativa",
        proximaCobranca: "2026-12-20",
        vigenteAte: null,
        prazoDoPagamento: null,
      },
    });
    expect(p.uso.empresas.limite).toBeNull();
    expect(p.uso.classificacoes.limite).toBe(1000);
  });

  it("a Assinatura vence a Conta de teste e a Conta aparece como Assinatura para o dono", async () => {
    const conta = await h.criarConta();
    await dono.requisitar(`/admin/contas/${conta.id}/plano`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plano: "pro", motivo: "Convidado" }),
    });
    expect((await plano(conta)).origem).toBe("teste");

    await assinar(conta);

    expect((await plano(conta)).origem).toBe("assinatura");
    const lista = async (query: string) =>
      (await (await dono.requisitar(`/admin/contas?${query}`)).json()) as ListaDeContasDoAdmin;
    const porAssinatura = await lista(`origem=assinatura&q=${encodeURIComponent(conta.email)}`);
    expect(porAssinatura.linhas).toEqual([
      expect.objectContaining({ id: conta.id, plano: "pro", origem: "assinatura" }),
    ]);
    const porTeste = await lista(`origem=teste&q=${encodeURIComponent(conta.email)}`);
    expect(porTeste.linhas).toEqual([]);
    const revogada = await dono.requisitar(`/admin/contas/${conta.id}/plano/revogar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ motivo: "Agora paga" }),
    });
    expect(((await revogada.json()) as ContaDoAdmin).origem).toBe("assinatura");
  });

  it("sem Conta correspondente o evento é confirmado e ignorado", async () => {
    const r = await h.enviarWebhook(
      eventoDeAssinatura("created", { created: segundos(), clienteId: "cus_desconhecido" }),
    );

    expect(r.status).toBe(200);
  });

  it("confirma e ignora eventos de outros tipos", async () => {
    const r = await h.enviarWebhook({
      id: "evt_outro",
      type: "invoice.created",
      created: segundos(),
      data: { object: {} },
    });

    expect(r.status).toBe(200);
  });
});

describe("webhook: idempotência e ordem", () => {
  it("evento repetido não muda nada", async () => {
    const conta = await h.criarConta();
    await assinar(conta, 30);
    const cancelar = evento(conta, "updated", {
      cancelaNoFimDoPeriodo: true,
      fimDoPeriodo: segundos() + 30 * DIA,
    });
    const reativar = evento(conta, "updated", { fimDoPeriodo: segundos() + 30 * DIA });
    await h.enviarWebhook(cancelar);
    await h.enviarWebhook(reativar);

    // O Stripe reentrega o evento de cancelamento (mesmo id, mesmo instante): não pode cancelar de novo.
    const r = await h.enviarWebhook(cancelar);

    expect(r.status).toBe(200);
    expect((await plano(conta)).assinatura.estado).toBe("ativa");
  });

  it("falha repetida avisa uma vez só", async () => {
    const conta = await h.criarConta();
    await assinar(conta);
    const falha = evento(conta, "updated", { status: "past_due", fimDoPeriodo: segundos() + DIA });

    await h.enviarWebhook(falha);
    await h.enviarWebhook(falha);
    await h.enviarWebhook(
      evento(conta, "updated", { status: "past_due", fimDoPeriodo: segundos() + DIA }),
    );

    expect(h.emailsPara(conta.email).filter((e) => e.assunto.includes("pagamento"))).toHaveLength(
      1,
    );
  });

  it("ignora evento que chega fora de ordem", async () => {
    const conta = await h.criarConta();
    await assinar(conta, 30);
    await h.enviarWebhook(
      evento(conta, "updated", {
        status: "canceled",
        created: segundos() + 60,
      }),
    );

    // Evento mais antigo que o último aplicado: a Assinatura continua encerrada.
    await h.enviarWebhook(evento(conta, "updated", { created: segundos() + 30 }));

    expect((await plano(conta)).plano).toBe("gratuito");
  });
});

describe("webhook: verificação da assinatura do Stripe", () => {
  const corpoDe = (conta: ContaDeTeste) =>
    evento(conta, "created", { fimDoPeriodo: segundos() + 30 * DIA });

  it.each([
    ["segredo errado", { segredo: "whsec_outro" }],
    ["sem cabeçalho", { cabecalho: null }],
    ["cabeçalho malformado", { cabecalho: "lixo" }],
    ["instante velho demais", { instante: segundos() - 3600 }],
  ])("recusa o evento com %s e não muda o Plano", async (_nome, forjar) => {
    const conta = await h.criarConta();

    const r = await h.enviarWebhook(corpoDe(conta), forjar);

    expect(r.status).toBe(400);
    expect((await problema(r)).codigo).toBe("webhook_invalido");
    expect((await plano(conta)).plano).toBe("gratuito");
  });

  it("recusa o corpo adulterado depois de assinado", async () => {
    const conta = await h.criarConta();
    const outra = await h.criarConta();
    const corpo = JSON.stringify(corpoDe(conta));
    const cabecalho = assinarCorpo(corpo, undefined, segundos());

    const r = await h.enviarWebhook(corpo.replaceAll(conta.id, outra.id), { cabecalho });

    expect(r.status).toBe(400);
    expect((await plano(outra)).plano).toBe("gratuito");
  });

  it("recusa corpo assinado que não é um evento", async () => {
    expect((await h.enviarWebhook("não é json")).status).toBe(400);
    expect((await h.enviarWebhook({ qualquer: "coisa" })).status).toBe(400);
  });
});

describe("cancelamento", () => {
  it("mantém o Pro até o fim do período pago e depois volta ao Gratuito", async () => {
    const conta = await h.criarConta();
    await assinar(conta, 10);

    await h.enviarWebhook(
      evento(conta, "updated", {
        cancelaNoFimDoPeriodo: true,
        fimDoPeriodo: segundos() + 10 * DIA,
      }),
    );

    const cancelada = await plano(conta);
    expect(cancelada).toMatchObject({
      plano: "pro",
      origem: "assinatura",
      assinatura: { estado: "cancelada", vigenteAte: "2026-11-30", proximaCobranca: null },
    });
    ficarMais(9);
    expect((await plano(conta)).plano).toBe("pro");

    ficarMais(2);
    const depois = await plano(conta);
    expect(depois).toMatchObject({ plano: "gratuito", assinatura: { estado: "nenhuma" } });
    ficarMais(-11);
  });

  it("o evento de encerramento volta a Conta ao Gratuito", async () => {
    const conta = await h.criarConta();
    await assinar(conta);

    await h.enviarWebhook(evento(conta, "deleted", { status: "canceled" }));

    expect(await plano(conta)).toMatchObject({
      plano: "gratuito",
      assinatura: { estado: "nenhuma" },
    });
  });

  it("o encerramento de uma Assinatura antiga não derruba a nova", async () => {
    const conta = await h.criarConta();
    await assinar(conta);
    await h.enviarWebhook(evento(conta, "deleted", { status: "canceled" }));
    await assinar(conta, 30, { assinaturaId: "sub_nova" });

    await h.enviarWebhook(evento(conta, "deleted", { status: "canceled" }));

    expect((await plano(conta)).plano).toBe("pro");
  });
});

describe("falha de pagamento", () => {
  it("avisa o contador, dá prazo de tolerância e depois volta ao Gratuito mantendo os dados visíveis", async () => {
    const conta = await h.criarConta();
    await assinar(conta, 5);
    empresasPorConta.set(conta.id, 4);

    await h.enviarWebhook(
      evento(conta, "updated", { status: "past_due", fimDoPeriodo: segundos() + 5 * DIA }),
    );

    const pendente = await plano(conta);
    expect(pendente).toMatchObject({
      plano: "pro",
      assinatura: { estado: "pagamento_pendente", prazoDoPagamento: "2026-11-27" },
    });
    const aviso = h.emailsPara(conta.email).find((e) => e.assunto.includes("pagamento"));
    expect(aviso?.texto).toContain("2026-11-27");
    expect(aviso?.texto).toContain("/conta/plano");

    ficarMais(6);
    expect((await plano(conta)).plano).toBe("pro");
    ficarMais(2);
    const gratuito = await plano(conta);
    expect(gratuito).toMatchObject({ plano: "gratuito", assinatura: { estado: "nenhuma" } });
    // O que já existe continua à vista (4 Empresas atendidas num Plano de 1); só criar bloqueia.
    expect(gratuito.uso.empresas).toEqual({ usadas: 4, limite: 1, situacao: "atingido" });
    const nova = await post(conta, "/_teste/empresa");
    expect(nova.status).toBe(402);
    expect((await problema(nova)).codigo).toBe("limite_do_plano_atingido");
    ficarMais(-8);
  });

  it("pagar antes do prazo limpa o pagamento pendente", async () => {
    const conta = await h.criarConta();
    await assinar(conta);
    await h.enviarWebhook(
      evento(conta, "updated", { status: "past_due", fimDoPeriodo: segundos() + DIA }),
    );
    expect((await plano(conta)).assinatura.estado).toBe("pagamento_pendente");

    await h.enviarWebhook(evento(conta, "updated", { fimDoPeriodo: segundos() + 31 * DIA }));

    expect(await plano(conta)).toMatchObject({
      plano: "pro",
      assinatura: { estado: "ativa", prazoDoPagamento: null, proximaCobranca: "2026-12-21" },
    });
  });
});

describe("portal do assinante", () => {
  it("leva quem tem Assinatura ao portal do Stripe, com o cliente da própria Conta", async () => {
    const conta = await h.criarConta();
    await assinar(conta);

    const r = await post(conta, "/contas/eu/assinatura/portal");

    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ url: `https://portal.stripe.teste/cus_${conta.id}` });
    expect(h.stripe.portais.at(-1)).toEqual({
      clienteId: `cus_${conta.id}`,
      urlRetorno: "http://web.teste/conta/plano",
    });
  });

  it("recusa a Conta sem Assinatura", async () => {
    const r = await post(await h.criarConta(), "/contas/eu/assinatura/portal");

    expect(r.status).toBe(409);
    expect((await problema(r)).codigo).toBe("conta_sem_assinatura");
  });
});

describe("isolamento entre Contas", () => {
  it("a Assinatura de uma Conta não vale para outra nem abre o portal dela", async () => {
    const dona = await h.criarConta();
    const intrusa = await h.criarConta();
    await assinar(dona);
    const portaisAntes = h.stripe.portais.length;

    expect((await plano(intrusa)).plano).toBe("gratuito");
    const r = await post(intrusa, "/contas/eu/assinatura/portal");

    expect(r.status).toBe(409);
    expect(h.stripe.portais).toHaveLength(portaisAntes);
    expect((await plano(dona)).plano).toBe("pro");
  });
});
