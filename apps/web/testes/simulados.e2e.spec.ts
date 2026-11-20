import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { abrir, novoEmail } from "./acesso-auxiliares";
import { SIMULADA } from "./e2e-portas";

// Provedores simulados (issue #104) contra a pilha de verdade com `PROVEDORES_SIMULADOS=true`: o login com
// Google e a Assinatura do Pro funcionam de ponta a ponta sem credenciais, pelas telas locais de consentimento,
// checkout e portal, e o painel de desenvolvimento dispara os eventos que o Stripe dispararia.
test.use({ baseURL: `http://localhost:${SIMULADA.web}` });

const semViolacoes = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

// Entrar com o Google pela tela de consentimento simulada, escolhendo o e-mail e se ele é verificado.
const entrarComGoogle = async (page: Page, email: string, verificado: boolean) => {
  await abrir(page, "/entrar");
  await expect(page.getByText(/Google simulado: o botão abre uma tela local/)).toBeVisible();
  await page.getByRole("button", { name: "Entrar com o Google" }).click();
  await page.waitForURL(/\/simulado\/google\?/);
  await expect(page.getByRole("heading", { name: "Escolha uma conta do Google" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Google simulado" })).toBeVisible();
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page
    .getByRole("button", {
      name: verificado ? "Continuar com e-mail verificado" : "Continuar com e-mail não verificado",
    })
    .click();
};

// Conta nova pelo Google simulado, já com os termos aceitos e dentro do painel.
const contaPeloGoogle = async (page: Page) => {
  const email = novoEmail();
  await entrarComGoogle(page, email, true);
  await expect(page).toHaveURL(/\/cadastro\/termos/);
  await page.getByRole("checkbox", { name: /Li e aceito/ }).click();
  await page.getByRole("button", { name: "Aceitar e continuar" }).click();
  await expect(page).toHaveURL("/empresas");
  return email;
};

test("Google simulado: Conta nova aceita os termos, e e-mail não verificado não entra", async ({
  page,
}) => {
  await abrir(page, "/entrar");
  await page.getByRole("button", { name: "Entrar com o Google" }).click();
  await page.waitForURL(/\/simulado\/google\?/);
  await semViolacoes(page);

  const email = await contaPeloGoogle(page);
  await abrir(page, "/conta");
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Conta", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");

  // A mesma Conta volta pelo Google sem repetir o aceite: o vínculo é por e-mail verificado.
  await entrarComGoogle(page, email, true);
  await expect(page).toHaveURL("/empresas");
  await page.context().clearCookies();

  // O Google não verificou o e-mail: nada é criado nem ligado, como no provedor real.
  await entrarComGoogle(page, novoEmail(), false);
  await expect(page).toHaveURL(/\/entrar\?error=/);
  await expect(page.getByText("Não ligamos o login do Google a nenhuma Conta")).toBeVisible();
});

test("Google simulado: cancelar volta a Entrar", async ({ page }) => {
  await abrir(page, "/entrar");
  await page.getByRole("button", { name: "Entrar com o Google" }).click();
  await page.waitForURL(/\/simulado\/google\?/);
  await page.getByRole("link", { name: "Cancelar" }).click();
  await expect(page).toHaveURL("/entrar?error=access_denied");
  await expect(page.getByText("Você cancelou a entrada com o Google")).toBeVisible();
});

test("Stripe simulado: assinar, trocar cartão, cancelar e voltar ao Gratuito", async ({ page }) => {
  await contaPeloGoogle(page);

  // Assinar o Pro: checkout simulado; cartão recusado não assina, aprovado sim.
  await abrir(page, "/conta/plano");
  await expect(page.getByRole("status").filter({ hasText: "Stripe simulado" })).toBeVisible();
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await page.getByRole("button", { name: "Assinar o Pro, R$ 99 por mês" }).click();
  await page.waitForURL(/\/simulado\/stripe\//);
  await expect(page.getByRole("heading", { name: "Conferai Pro" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Stripe simulado" })).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("link", { name: /Pagar com o cartão recusado/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Cartão recusado" })).toBeVisible();
  await abrir(page, page.url());
  await page.getByRole("button", { name: /Pagar com o cartão aprovado/ }).click();
  await expect(page).toHaveURL("/conta/plano?checkout=sucesso");
  await expect(page.getByText("Assinatura do Pro ativa")).toBeVisible();

  // Falha de pagamento pelo painel de desenvolvimento: o Pro segue, em prazo de tolerância.
  await page.getByRole("link", { name: "Painel de desenvolvimento" }).click();
  await abrir(page, "/simulado");
  await semViolacoes(page);
  await page.getByRole("button", { name: "Disparar falha de pagamento" }).click();
  await expect(page.getByText("Pagamento pendente, em prazo de tolerância")).toBeVisible();
  await abrir(page, "/conta/plano");
  await expect(page.getByText(/O pagamento falhou. Atualize o cartão até/)).toBeVisible();

  // Portal simulado: o cartão novo (aprovado) cobra de novo e a Assinatura volta ao normal.
  await page.getByRole("button", { name: "Atualizar cartão" }).click();
  await page.waitForURL(/\/simulado\/stripe\//);
  await expect(page.getByRole("heading", { name: "Gerenciar Assinatura" })).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("button", { name: /Trocar o cartão \(cartão aprovado\)/ }).click();
  await expect(page).toHaveURL("/conta/plano");
  await expect(page.getByText("Assinatura do Pro ativa")).toBeVisible();

  // Cancelar no portal: o Pro continua até o fim do período pago.
  await page.getByRole("button", { name: "Gerenciar Assinatura" }).click();
  await page.waitForURL(/\/simulado\/stripe\//);
  await page.getByRole("button", { name: /Cancelar a Assinatura no fim do período/ }).click();
  await expect(page).toHaveURL("/conta/plano");
  await expect(page.getByText(/Assinatura cancelada, o Pro continua/)).toBeVisible();

  // Fim do prazo de tolerância: o Stripe encerra e a Conta volta ao Gratuito.
  await abrir(page, "/simulado");
  await page.getByRole("button", { name: "Encerrar o prazo de tolerância" }).click();
  await expect(page.getByText("Sem Assinatura")).toBeVisible();
  await abrir(page, "/conta/plano");
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await expect(page.getByRole("button", { name: "Assinar o Pro, R$ 99 por mês" })).toBeVisible();
});

test("o painel de desenvolvimento avisa quando a Conta não tem Assinatura", async ({ page }) => {
  await contaPeloGoogle(page);

  await abrir(page, "/simulado");
  await page.getByRole("button", { name: "Disparar falha de pagamento" }).click();
  await expect(page.getByText("Esta Conta não tem Assinatura vigente")).toBeVisible();
});
