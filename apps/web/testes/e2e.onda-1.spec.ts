import { expect, type Page, test } from "@playwright/test";
import { entrarComo, enviarEvento, hidratada, semViolacoes, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";
import { PRECO_PRO, URL_DO_STRIPE } from "./stripe-falso";

// Fluxo ponta a ponta da onda 1 (issue #39) contra a pilha real: Conta nova, Empresa atendida pelo CNPJ, Item com
// Classificação por regra confirmada, Simulação a partir do Item e Assinatura do Pro em modo de testes. Tudo pela
// tela; a única chamada fora dela é o webhook do Stripe, que o falso não entrega sozinho (como em e2e.plano).

// 04011010 (Leite integral): a tabela oficial tem um só cClassTrib (200003), então a regra sugere e não pergunta.
// Alíquota zero: os totais saem em R$ 0,00 (o resultado com valor exige corrigir o cClassTrib, como em e2e.simulacao).
const NCM = "04011010";
const EMAIL = "contador-onda1@e2e.teste";
const c = CNPJS_DA_FONTE.ativo;
const CNPJ = `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
const RAZAO_DA_FONTE = "EXEMPLO COMERCIO DE EMBALAGENS LTDA";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
};

test("onda 1: Conta nova cadastra Empresa atendida, classifica um Item, simula e assina o Pro", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const { page, id: contaId } = await entrarComo(browser, EMAIL);

  // 1 e 2: a primeira Empresa atendida pelo CNPJ. O CNPJ preenche os dados públicos; o regime o contador escolhe.
  await abrir(page, "/empresas");
  await expect(page.getByRole("heading", { name: "Nenhuma Empresa atendida ainda" })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar Empresa atendida" }).first().click();
  await expect(page).toHaveURL("/empresas/nova");
  await hidratada(page);
  await page.getByLabel("CNPJ").fill(CNPJ);
  await expect(page.getByText("Dados preenchidos a partir dos dados públicos")).toBeVisible();
  await expect(page.getByLabel("Razão social")).toHaveValue(RAZAO_DA_FONTE);
  const cadastrarEmpresa = page.getByRole("button", { name: "Cadastrar Empresa atendida" });
  await expect(cadastrarEmpresa).toBeDisabled();
  await page.getByRole("combobox", { name: "Regime" }).click();
  await page.getByRole("option", { name: "Lucro Real" }).click();
  await expect(cadastrarEmpresa).toBeEnabled();
  await semViolacoes(page);
  await cadastrarEmpresa.click();
  await expect(page).toHaveURL(/\/empresas\/[0-9a-f-]{36}$/);
  const empresaId = page.url().split("/").pop() as string;
  await expect(page.getByText(RAZAO_DA_FONTE).first()).toBeVisible();
  await abrir(page, "/empresas");
  await expect(page.getByRole("row", { name: new RegExp(RAZAO_DA_FONTE) })).toContainText(CNPJ);

  // 3: o Item com NCM que a regra classifica nasce Sugerida, e a Classificação é confirmada no painel do Item.
  const itens = `/empresas/${empresaId}/itens`;
  await abrir(page, itens);
  await expect(
    page.getByRole("heading", { name: "Esta Empresa atendida ainda não tem Itens" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Novo Item/ }).click();
  await expect(page).toHaveURL(`${itens}/novo`);
  await hidratada(page);
  await page.getByLabel("Descrição").fill("Leite integral");
  await page.getByLabel("NCM").fill(NCM);
  await page.getByRole("button", { name: "Salvar Item" }).click();
  await expect(page).toHaveURL(itens);
  const linhaDoLeite = page.getByRole("row", { name: /Leite integral/ });
  await expect(linhaDoLeite).toContainText("Sugerida");
  await expect(linhaDoLeite).toContainText("por regra");
  await expect(linhaDoLeite).toContainText("200003");

  await page.getByRole("link", { name: "Leite integral" }).click();
  await expect(page).toHaveURL(/[?&]item=[0-9a-f-]{36}/);
  const itemId = new URL(page.url()).searchParams.get("item") as string;
  const painel = page.getByRole("group", { name: "Rastreabilidade do resultado" });
  await expect(painel).toContainText("Versão das tabelas");
  await expect(page.getByText(/a responsabilidade por ela são do\s+profissional/)).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("button", { name: /^Confirmar Classificação/ }).click();
  await expect(page.getByRole("button", { name: /^Reabrir/ })).toBeVisible();
  await expect(page.getByText("Confirmada").first()).toBeVisible();
  await expect(page.getByText(EMAIL).first()).toBeVisible();
  await abrir(page, itens);
  await expect(page.getByRole("row", { name: /Leite integral/ })).toContainText("Confirmada");

  // 4: a Simulação sai do próprio Item, já marcado; sem Classificação sugerida o aviso de dependência não aparece.
  await abrir(page, `${itens}?item=${itemId}`);
  await page.getByRole("link", { name: "Simular este Item" }).click();
  await expect(page).toHaveURL(`/empresas/${empresaId}/simulacoes/nova?item=${itemId}`);
  await hidratada(page);
  await expect(page.getByRole("checkbox", { name: "Incluir Leite integral" })).toBeChecked();
  await expect(page.getByText("O resultado depende de")).toHaveCount(0);
  await page.getByLabel("Valor de Leite integral").fill("1000,00");
  await page.getByLabel("Quantidade de Leite integral").fill("2");
  await page.getByRole("button", { name: /^Simular/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0001");
  await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
    "Versão 01",
  );
  await expect(page.getByRole("row", { name: /Leite integral/ })).toContainText("200003");
  // Totais: a lista de definições (dl) com CBS, IBS e Imposto Seletivo, cada um com o seu valor; o Total devido vem à parte.
  await expect(page.locator("dl").filter({ hasText: "Imposto Seletivo" })).toContainText(
    /CBS\s*R\$ 0,00\s*IBS\s*R\$ 0,00\s*Imposto Seletivo\s*R\$ 0,00/,
  );
  await expect(page.getByText("Total devido")).toBeVisible();
  await semViolacoes(page);

  // 5: assina o Pro; o checkout falso recebe o preço do Pro e a Conta. De volta, o webhook chega e o Plano muda.
  await abrir(page, "/conta/plano");
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await page.getByRole("button", { name: /Assinar o Pro/ }).click();
  await page.waitForURL(`${URL_DO_STRIPE}/pagina/checkout/${contaId}`);
  const registro = (await (await fetch(`${URL_DO_STRIPE}/registro`)).json()) as {
    campos: Record<string, string>;
  }[];
  expect(registro.find((p) => p.campos.client_reference_id === contaId)?.campos).toMatchObject({
    mode: "subscription",
    "line_items[0][price]": PRECO_PRO,
    "subscription_data[metadata][contaId]": contaId,
  });

  const emTrintaDias = Math.floor(Date.now() / 1000) + 30 * 86_400;
  await page.goto(`${URL_WEB}/conta/plano?checkout=sucesso`);
  await hidratada(page);
  await expect(page.getByText("Processando o pagamento")).toBeVisible();
  await enviarEvento(contaId, "created", { fimDoPeriodo: emTrintaDias });
  await expect(page.getByText("Assinatura do Pro ativa")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Próxima cobrança")).toBeVisible();
  // O uso do mês reflete o fluxo: a Classificação confirmada e a Simulação feita contam no limite.
  const uso = page.getByRole("region", { name: "Uso do mês" });
  await expect(uso.getByRole("progressbar", { name: "Classificações, 1 de 1.000" })).toBeVisible();
  await expect(uso.getByText("1 usadas, ilimitadas")).toHaveCount(2); // Empresas atendidas e Simulações
  await semViolacoes(page);
});
