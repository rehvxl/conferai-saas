import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql, URL_API } from "./e2e-apoio";
import { EMAIL_DO_DONO } from "./e2e-preparar";
import { PRECO_PRO, SEGREDO_DO_WEBHOOK, URL_DO_STRIPE } from "./stripe-falso";

const consumir = (contaId: string, recurso: "classificacao" | "simulacao", usadas: number) =>
  sql(
    `insert into planos.consumo (conta_id, periodo, recurso, usadas)
     values ('${contaId}', date_trunc('month', now() at time zone 'America/Sao_Paulo')::date, '${recurso}', ${usadas})
     on conflict (conta_id, periodo, recurso) do update set usadas = ${usadas}`,
  );

test("C2: o contador vê o Plano Gratuito, o consumo do mês e o aviso perto do limite", async ({
  browser,
}) => {
  const { page, id } = await entrarComo(browser, "contador-c2@e2e.teste");

  await page.goto("/conta/plano");
  await expect(page.getByRole("heading", { name: "Plano e uso", level: 1 })).toBeVisible();
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  const uso = page.getByRole("region", { name: "Uso do mês" });
  await expect(uso.getByText("0 de 1", { exact: true })).toBeVisible();
  await expect(uso.getByText("0 de 20", { exact: true })).toHaveCount(2);
  await expect(page.getByRole("button", { name: /Assinar o Pro/ })).toBeEnabled();
  await expect(page.getByText("Perto do limite")).toHaveCount(0);
  await semViolacoes(page);

  consumir(id, "classificacao", 16);
  await page.reload();
  await expect(uso.getByText("16 de 20", { exact: true })).toBeVisible();
  await expect(uso.getByText("Perto do limite")).toBeVisible();
  await expect(page.getByText("Você está perto de um limite do Plano")).toBeVisible();

  consumir(id, "classificacao", 20);
  await page.reload();
  await expect(uso.getByText("Limite atingido")).toBeVisible();
  await expect(page.getByText("Você atingiu um limite do Plano")).toBeVisible();
  await semViolacoes(page);
});

test("AD1: o dono concede e revoga a Conta de teste, e o contador vê o efeito em C2", async ({
  browser,
}) => {
  const email = "contador-ad1@e2e.teste";
  const contador = await entrarComo(browser, email);
  const dono = await entrarComo(browser, EMAIL_DO_DONO);

  // Quem não é o dono não encontra a rota.
  await contador.page.goto("/admin/contas");
  await expect(contador.page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();

  const admin = dono.page;
  await admin.goto(`/admin/contas?q=${encodeURIComponent(email)}`);
  await hidratada(admin);
  await admin.getByRole("link", { name: email }).click();
  const detalhe = admin.getByRole("region", { name: "Detalhe da Conta" });
  await expect(detalhe.getByText("Gratuito", { exact: true })).toBeVisible();

  // Motivo é obrigatório.
  await detalhe.getByRole("button", { name: "Conceder Plano" }).click();
  await expect(detalhe.getByText("Diga o motivo da concessão")).toBeVisible();

  await detalhe.getByLabel("Motivo", { exact: true }).fill("Teste com contador convidado");
  await detalhe.getByRole("button", { name: "Conceder Plano" }).click();
  await expect(admin.getByText("Plano Pro concedido como Conta de teste")).toBeVisible();
  await expect(detalhe.getByText("Conta de teste", { exact: true })).toBeVisible();

  await contador.page.goto("/conta/plano");
  await expect(
    contador.page.getByText("Conta de teste, Plano concedido manualmente"),
  ).toBeVisible();
  await expect(contador.page.getByText("Teste com contador convidado")).toBeVisible();
  await expect(
    contador.page.getByRole("region", { name: "Uso do mês" }).getByText("0 de 1.000"),
  ).toBeVisible();

  await detalhe.getByRole("button", { name: "Revogar Conta de teste" }).click();
  await detalhe.getByLabel("Motivo da revogação").fill("Fim do período de testes");
  await detalhe.getByRole("button", { name: "Confirmar revogação" }).click();
  await expect(admin.getByText("Conta de teste revogada")).toBeVisible();

  const historico = admin.getByRole("region", { name: "Histórico de concessões e revogações" });
  await expect(historico.getByText("Fim do período de testes")).toBeVisible();
  await expect(historico.getByText("Teste com contador convidado")).toBeVisible();
  await expect(historico.getByText(EMAIL_DO_DONO).first()).toBeVisible();

  await contador.page.reload();
  await expect(contador.page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await semViolacoes(admin);
});

// O que o Stripe (ou `stripe listen`) entregaria ao webhook: evento assinado com o segredo de teste.
let relogioDoStripe = Math.floor(Date.now() / 1000);
const enviarEvento = async (
  contaId: string,
  tipo: "created" | "updated" | "deleted",
  dados: { status?: string; cancelaNoFim?: boolean; fimDoPeriodo: number },
) => {
  const instante = Math.floor(Date.now() / 1000);
  const corpo = JSON.stringify({
    id: `evt_e2e_${++relogioDoStripe}`,
    type: `customer.subscription.${tipo}`,
    created: relogioDoStripe,
    data: {
      object: {
        id: `sub_${contaId}`,
        customer: `cus_${contaId}`,
        status: dados.status ?? "active",
        cancel_at_period_end: dados.cancelaNoFim ?? false,
        items: { data: [{ current_period_end: dados.fimDoPeriodo }] },
        metadata: { contaId },
      },
    },
  });
  const assinatura = createHmac("sha256", SEGREDO_DO_WEBHOOK)
    .update(`${instante}.${corpo}`)
    .digest("hex");
  const r = await fetch(`${URL_API}/webhooks/stripe`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "stripe-signature": `t=${instante},v1=${assinatura}`,
    },
    body: corpo,
  });
  expect(r.status).toBe(200);
};

test("C2: o contador assina o Pro pelo Stripe, gerencia, cancela e tem o pagamento pendente", async ({
  browser,
}) => {
  const { page, id } = await entrarComo(browser, "contador-assinatura@e2e.teste");
  const emTrintaDias = Math.floor(Date.now() / 1000) + 30 * 86_400;

  // Assinar leva ao checkout do Stripe (o falso), com o preço do Pro e a Conta no pedido.
  await page.goto("/conta/plano");
  await hidratada(page);
  await page.getByRole("button", { name: /Assinar o Pro/ }).click();
  await page.waitForURL(`${URL_DO_STRIPE}/pagina/checkout/${id}`);
  const registro = (await (await fetch(`${URL_DO_STRIPE}/registro`)).json()) as {
    campos: Record<string, string>;
  }[];
  expect(registro.find((p) => p.campos.client_reference_id === id)?.campos).toMatchObject({
    mode: "subscription",
    "line_items[0][price]": PRECO_PRO,
    "subscription_data[metadata][contaId]": id,
  });

  // De volta do checkout o webhook ainda não chegou: a tela espera e se atualiza sozinha quando ele chega.
  await page.goto("/conta/plano?checkout=sucesso");
  await hidratada(page);
  await expect(page.getByText("Processando o pagamento")).toBeVisible();
  await enviarEvento(id, "created", { fimDoPeriodo: emTrintaDias });
  await expect(page.getByText("Assinatura do Pro ativa")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Próxima cobrança")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Uso do mês" }).getByText("0 de 1.000"),
  ).toBeVisible();
  await semViolacoes(page);

  // Gerenciar Assinatura leva ao portal do assinante.
  await page.getByRole("button", { name: "Gerenciar Assinatura" }).click();
  await page.waitForURL(`${URL_DO_STRIPE}/pagina/portal/cus_${id}`);

  // Cancelamento agendado: o Pro segue até o fim do período pago.
  await enviarEvento(id, "updated", { cancelaNoFim: true, fimDoPeriodo: emTrintaDias });
  await page.goto("/conta/plano");
  await expect(
    page.getByText("Assinatura cancelada, o Pro continua até o fim do período pago"),
  ).toBeVisible();
  await expect(page.getByText("Pro vigente até")).toBeVisible();
  await expect(page.getByRole("button", { name: "Renovar o Pro" })).toBeVisible();
  await semViolacoes(page);

  // Falha de pagamento: o aviso com o prazo e a ação de atualizar o cartão.
  await enviarEvento(id, "updated", { status: "past_due", fimDoPeriodo: emTrintaDias });
  await page.goto("/conta/plano");
  await expect(page.getByText(/O pagamento falhou\. Atualize o cartão até/)).toBeVisible();
  await expect(page.getByText("Prazo para pagar")).toBeVisible();
  await page.getByRole("button", { name: "Atualizar cartão" }).click();
  await page.waitForURL(`${URL_DO_STRIPE}/pagina/portal/cus_${id}`);

  // Encerrada: volta ao Gratuito e o botão de assinar reaparece.
  await enviarEvento(id, "deleted", { status: "canceled", fimDoPeriodo: emTrintaDias });
  await page.goto("/conta/plano");
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await expect(page.getByRole("button", { name: /Assinar o Pro/ })).toBeEnabled();
});
