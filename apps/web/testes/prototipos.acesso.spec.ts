import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Estados das telas de acesso que dependem da resposta da API (a falsa de `api-falsa.mjs`): cada um é
// provocado pelo formulário, como a pessoa faria, e confere a mensagem e o axe nos dois temas. As telas e
// estados que a URL já determina estão no manifesto (`prototipo/rotas.ts`).
const temas = [
  ["claro", "light"],
  ["escuro", "dark"],
] as const;

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Antes da hidratação o clique ainda não tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};

const semViolacoes = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    r.violations.map((v) => ({ regra: v.id, nos: v.nodes.map((n) => n.target.join(" ")) })),
  ).toEqual([]);
};

for (const [nomeDoTema, colorScheme] of temas) {
  test.describe(`acesso, ${nomeDoTema}`, () => {
    test.use({ colorScheme });

    test("Entrar com senha errada mostra o aviso sem dizer se o e-mail existe", async ({
      page,
    }) => {
      await abrir(page, "/entrar");
      await page.getByLabel("E-mail").fill("contador@exemplo.com.br");
      await page.getByLabel("Senha", { exact: true }).fill("senha-errada");
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await expect(
        page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos" }),
      ).toBeVisible();
      await semViolacoes(page);
    });

    test("Entrar com e-mail não confirmado avisa e leva ao reenvio", async ({ page }) => {
      await abrir(page, "/entrar");
      await page.getByLabel("E-mail").fill("nao-confirmado@exemplo.com.br");
      await page.getByLabel("Senha", { exact: true }).fill("uma-senha-longa");
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await expect(page.getByText("Confirme seu e-mail para entrar")).toBeVisible();
      await semViolacoes(page);
      await page.getByRole("link", { name: "Reenviar o e-mail de confirmação" }).click();
      await expect(page).toHaveURL("/confirmar-email");
    });

    test("Confirmar e-mail com link válido mostra a Conta confirmada", async ({ page }) => {
      await abrir(page, "/confirmar-email?token=valido");
      await expect(page.getByRole("heading", { name: "E-mail confirmado" })).toBeVisible();
      await semViolacoes(page);
    });

    test("Confirmar e-mail com link inválido oferece novo e-mail", async ({ page }) => {
      await abrir(page, "/confirmar-email?token=expirado");
      await expect(page.getByRole("heading", { name: "Este link não vale mais" })).toBeVisible();
      await semViolacoes(page);
    });

    test("Reenviar a confirmação sem e-mail guardado pergunta o e-mail", async ({ page }) => {
      await abrir(page, "/confirmar-email");
      await page.getByRole("button", { name: "Reenviar e-mail de confirmação" }).click();
      await expect(page.getByText("Digite o e-mail usado no cadastro")).toBeVisible();
      await page.getByLabel("E-mail").fill("contador@exemplo.com.br");
      await page.getByRole("button", { name: "Reenviar e-mail de confirmação" }).click();
      await expect(page.getByText("Enviamos outro e-mail")).toBeVisible();
      await semViolacoes(page);
    });

    test("Recuperar senha dá sempre a mesma resposta", async ({ page }) => {
      await abrir(page, "/recuperar-senha");
      await page.getByLabel("E-mail").fill("ninguem@exemplo.com.br");
      await page.getByRole("button", { name: "Enviar link" }).click();
      await expect(
        page.getByText("Se houver uma Conta com este e-mail, enviamos o link"),
      ).toBeVisible();
      await semViolacoes(page);
    });

    test("Redefinir senha: link válido troca a senha e link vencido pede novo", async ({
      page,
    }) => {
      await abrir(page, "/redefinir-senha?token=valido");
      await page.getByLabel("Senha nova", { exact: true }).fill("outra-senha-longa");
      await page.getByLabel("Repita a senha nova").fill("outra-senha-longa");
      await page.getByRole("button", { name: "Salvar senha nova" }).click();
      await expect(page.getByRole("heading", { name: "Senha alterada" })).toBeVisible();
      await semViolacoes(page);

      await abrir(page, "/redefinir-senha?token=vencido");
      await page.getByLabel("Senha nova", { exact: true }).fill("outra-senha-longa");
      await page.getByLabel("Repita a senha nova").fill("outra-senha-longa");
      await page.getByRole("button", { name: "Salvar senha nova" }).click();
      await expect(page.getByRole("heading", { name: "Este link não vale mais" })).toBeVisible();
    });

    test("Termos após o Google exigem o aceite", async ({ page }) => {
      await abrir(page, "/cadastro/termos?proximo=/empresas");
      await page.getByRole("button", { name: "Aceitar e continuar" }).click();
      await expect(page.getByText("Aceite os Termos de uso")).toBeVisible();
      await semViolacoes(page);
      await page.getByRole("checkbox", { name: /Li e aceito/ }).click();
      await page.getByRole("button", { name: "Aceitar e continuar" }).click();
      await expect(page).toHaveURL(/\/empresas/);
    });
  });
}

test("o painel sem sessão leva a Entrar com o destino", async ({ browser }) => {
  const contexto = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await contexto.newPage();
  await page.goto("/empresas/e_7k2m9q/itens?filtro=a");
  await expect(page).toHaveURL(/\/entrar\?proximo=%2Fempresas%2Fe_7k2m9q%2Fitens%3Ffiltro%3Da/);
  await contexto.close();
});

test("Entrar, depois do login, volta ao destino interno e ignora destino externo", async ({
  page,
}) => {
  await abrir(page, "/entrar?proximo=//mal.exemplo");
  await page.getByLabel("E-mail").fill("contador@exemplo.com.br");
  await page.getByLabel("Senha", { exact: true }).fill("uma-senha-longa");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/localhost:61001\/empresas/);
});
