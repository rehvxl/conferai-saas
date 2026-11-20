import { expect, type Page, test } from "@playwright/test";

const E = "/empresas/e_7k2m9q";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // O React marca os nós que hidratou: antes disso nenhum clique tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};

test.describe("chaves de API (C6)", () => {
  test("cria uma chave só pelo teclado e mostra a chave inteira uma única vez", async ({
    page,
  }) => {
    await abrir(page, "/conta/chaves-api");
    await page.getByLabel("Nome da chave").fill("Sistema de teste");
    await page.keyboard.press("Enter");
    const grupo = page.getByText("Chave Sistema de teste criada");
    await expect(grupo).toBeVisible();
    await expect(page.getByText("Esta é a única vez que a chave inteira aparece")).toBeVisible();
    await expect(page.getByRole("row", { name: /Sistema de teste/ })).toBeVisible();
  });

  test("nome vazio explica o problema e não cria", async ({ page }) => {
    await abrir(page, "/conta/chaves-api");
    await page.getByRole("button", { name: "Criar chave" }).click();
    await expect(page.getByText("Dê um nome à chave.")).toBeVisible();
  });

  test("revogar pede confirmação com o nome da chave, leva o foco a ela e não desfaz ao cancelar", async ({
    page,
  }) => {
    await abrir(page, "/conta/chaves-api");
    await page.getByRole("button", { name: "Revogar a chave Script de conferência" }).click();
    const confirmacao = page.getByText("Revogar a chave Script de conferência?");
    await expect(confirmacao).toBeVisible();
    // O foco vai à confirmação: quem usa teclado ou leitor de tela não o perde.
    await expect(page.locator("[tabindex='-1']:focus")).toContainText("Revogar a chave");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmacao).toHaveCount(0);
    await page.getByRole("button", { name: "Revogar a chave Script de conferência" }).click();
    await page.getByRole("button", { name: "Revogar chave" }).click();
    await expect(page.getByText("Chave Script de conferência revogada em")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Revogar a chave Script de conferência" }),
    ).toHaveCount(0);
  });
});

test.describe("sandbox (P8)", () => {
  test("executa um caso de referência e mostra a Versão das tabelas", async ({ page }) => {
    await abrir(page, "/desenvolvedores/sandbox");
    await page.getByRole("button", { name: "Executar o caso R-03" }).click();
    await expect(page.getByRole("heading", { name: "Resposta do caso R-03" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toBeVisible();
  });

  test("verificar XML sem texto pede o XML", async ({ page }) => {
    await abrir(page, "/desenvolvedores/sandbox?aba=verificar");
    await page.getByRole("button", { name: "Verificar XML" }).click();
    await expect(page.getByText("Cole um XML ou escolha um arquivo para verificar.")).toBeVisible();
  });

  test("XML com estrutura inválida diz que os valores não foram conferidos", async ({ page }) => {
    await abrir(page, "/desenvolvedores/sandbox?aba=verificar");
    await page.getByRole("button", { name: "XML com estrutura inválida" }).click();
    await page.getByRole("button", { name: "Verificar XML" }).click();
    await expect(page.getByText("Estrutura inválida, 2 erros")).toBeVisible();
    await expect(page.getByText("Os valores não foram conferidos")).toBeVisible();
  });
});

test.describe("lote (L1)", () => {
  test("cancelar um lote em andamento mantém o que já foi classificado como sugerido", async ({
    page,
  }) => {
    await abrir(page, `${E}/itens/lotes/l_8c4n6`);
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByText("Lote cancelado em 612 de 1.240 Itens")).toBeVisible();
    await expect(page.getByText("continuam sugeridos")).toBeVisible();
  });

  test("início do lote perto do limite avisa que o lote para ao atingi-lo", async ({ page }) => {
    await abrir(page, `${E}/itens/lotes/novo`);
    await page.getByLabel("Planilha de Itens").setInputFiles({
      name: "catalogo-2026.xlsx",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("x"),
    });
    await expect(page.getByText("restam 188 Classificações no mês")).toBeVisible();
    await page.getByRole("button", { name: "Iniciar lote" }).click();
    await expect(page).toHaveURL(`${E}/itens/lotes/l_9d1k5`);
    await expect(page.getByText("O lote parou ao atingir o limite do Plano")).toBeVisible();
  });

  test("lote de outra Conta ou inexistente responde não encontrado", async ({ page }) => {
    const r = await page.goto(`${E}/itens/lotes/l_inexistente`);
    expect(r?.status()).toBe(404);
  });
});

test.describe("Simples Nacional (T7)", () => {
  test("o aviso de cobertura parcial vem antes de qualquer número e o PGDAS-D aparece como não coberto", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/simples-nacional");
    // `tabelas/loading.tsx` faz o Next transmitir a tela e deixar, por instantes, uma cópia oculta fora de #conteudo.
    const conteudo = page.locator("#conteudo");
    const aviso = conteudo.getByText(
      "Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta",
    );
    await expect(aviso).toBeVisible();
    const alturaAviso = (await aviso.boundingBox())?.y ?? 0;
    const alturaCbs = (await conteudo.getByText("R$ 90,00").first().boundingBox())?.y ?? 0;
    expect(alturaAviso).toBeLessThan(alturaCbs);
    await expect(conteudo.getByText("Não coberto")).toBeVisible();
  });

  test("data resolve para a Versão e a URL passa a ter `versao`", async ({ page }) => {
    await page.goto("/tabelas/simples-nacional?em=2026-10-15");
    await expect(page).toHaveURL(/versao=T-0042/);
    await expect(page).not.toHaveURL(/em=/);
  });
});
