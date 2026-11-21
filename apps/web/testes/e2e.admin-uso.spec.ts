import { expect, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql, URL_API } from "./e2e-apoio";
import { EMAIL_DO_DONO } from "./e2e-preparar";

// AD2 (uso e custo de IA) contra a pilha real. A IA não roda aqui: o uso entra pelo banco de teste, nas tabelas
// que a API soma no mês (`sugestao_ia.chamada` e `sugestao_ia.orcamento_mensal`).
test("AD2: o dono vê o resumo e a lista de uso de IA ordenada pela API; quem não é o dono não encontra a rota", async ({
  browser,
}) => {
  const contador = await entrarComo(browser, "contador-ad2@e2e.teste");

  // Quem não é o dono não encontra a página nem a API.
  await contador.page.goto("/admin/uso");
  await expect(contador.page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  expect((await contador.page.request.get(`${URL_API}/admin/uso/resumo`)).status()).toBe(404);

  const dono = await entrarComo(browser, EMAIL_DO_DONO);
  const muitoUso = await entrarComo(browser, "uso-ad2-muitas@e2e.teste");
  const muitoCusto = await entrarComo(browser, "uso-ad2-caro@e2e.teste");

  // Uma Conta com muitas chamadas e pouco custo; outra com uma chamada e custo acima do limite (padrão do
  // Gratuito, US$ 0,50 por mês).
  const periodo = sql(
    "select (date_trunc('month', now() at time zone 'America/Sao_Paulo'))::date::text",
  );
  sql(`insert into sugestao_ia.chamada (id, conta_id, hash_entrada, modelo, tokens_entrada, tokens_saida, custo_usd, em)
    select '${muitoUso.id}_' || g::text, '${muitoUso.id}', 'h' || g::text, 'claude-haiku-5-5', 10, 5, 0.001, now()
    from generate_series(1, 500) g`);
  sql(`insert into sugestao_ia.chamada (id, conta_id, hash_entrada, modelo, tokens_entrada, tokens_saida, custo_usd, em)
    values ('${muitoCusto.id}_1', '${muitoCusto.id}', 'h1', 'claude-haiku-5-5', 10, 5, 25, now())`);
  sql(`insert into sugestao_ia.orcamento_mensal (conta_id, periodo, custo_usd) values
    ('${muitoUso.id}', '${periodo}', 0.25), ('${muitoCusto.id}', '${periodo}', 25)`);

  const admin = dono.page;
  await admin.goto("/admin/uso", { waitUntil: "load" });
  await admin.locator("main").first().waitFor();
  await hidratada(admin);
  await expect(admin.getByRole("heading", { name: "Uso e custo de IA", level: 1 })).toBeVisible();

  // Contas por Plano: a primeira linha é o Gratuito. Outras Contas de testes rodam em paralelo, então só
  // conferimos que as nossas (dono, contador e as duas acima) entram na conta.
  const porPlano = admin.getByRole("region", { name: "Contas por Plano" });
  const gratuitos = Number(await porPlano.locator("dd").first().textContent());
  expect(gratuitos).toBeGreaterThanOrEqual(4);

  // Ordem padrão: por uso. A Conta das 500 chamadas vem primeiro, com o custo em duas casas e o limite.
  const tabela = admin.getByRole("region", { name: "Uso e custo de IA por Conta" });
  const primeira = tabela.locator("tbody tr").first();
  await expect(primeira).toContainText("uso-ad2-muitas@e2e.teste");
  await expect(primeira).toContainText("500");
  await expect(primeira).toContainText("US$ 0,25");
  await expect(primeira).toContainText("US$ 0,50");
  await expect(primeira).toContainText("Dentro do limite");

  // Por custo, a API reordena: a Conta de US$ 25 vai para o topo, com o limite atingido.
  await admin.goto("/admin/uso?ordem=custo", { waitUntil: "load" });
  await hidratada(admin);
  const porCusto = admin.getByRole("region", { name: "Uso e custo de IA por Conta" });
  await expect(porCusto.locator("tbody tr").first()).toContainText("uso-ad2-caro@e2e.teste");
  await expect(porCusto.locator("tbody tr").first()).toContainText("US$ 25,00");
  await expect(porCusto.locator("tbody tr").first()).toContainText("Limite atingido");

  // Orçamento ajustável: no detalhe da Conta (AD1), o dono sobe o limite dela, e AD2 passa a mostrá-lo.
  await admin.goto(`/admin/contas?q=uso-ad2-caro&conta=${muitoCusto.id}`, { waitUntil: "load" });
  await hidratada(admin);
  const limite = admin.getByLabel("Limite de gasto de IA desta Conta, US$ por mês");
  await expect(limite).toHaveValue("0.50");
  await limite.fill("30");
  await admin.getByRole("button", { name: "Salvar o limite" }).click();
  await expect(admin.getByText("Limite de gasto de IA desta Conta: US$ 30 por mês.")).toBeVisible();
  await admin.goto("/admin/uso?ordem=custo", { waitUntil: "load" });
  await hidratada(admin);
  const ajustada = admin
    .getByRole("region", { name: "Uso e custo de IA por Conta" })
    .locator("tbody tr")
    .first();
  await expect(ajustada).toContainText("US$ 30,00");
  await expect(ajustada).toContainText("Dentro do limite");

  // Sem o padrão do Plano na API, a seção do limite padrão não aparece na tela integrada.
  await expect(admin.getByRole("region", { name: "Limite de gasto de IA" })).toHaveCount(0);

  await semViolacoes(admin);
  await admin.emulateMedia({ colorScheme: "dark" });
  await semViolacoes(admin);
});
