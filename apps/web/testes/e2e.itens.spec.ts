import { expect, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Itens da Empresa atendida (I1 a I3) contra a pilha real: Postgres de teste, API e web. O estado da
// Classificação é provisório (#30): todo Item está sem Classificação.
const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
};

const cadastrarEmpresaPelaApi = async (page: Page, cnpj: string) => {
  const r = await page.context().request.post(`${URL_API}/empresas-atendidas`, {
    headers: { origin: URL_WEB },
    data: {
      cnpj,
      razaoSocial: "Itens Exemplo Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Ribeirão Preto",
      uf: "SP",
      regime: "Lucro Real",
    },
  });
  expect(r.status()).toBe(201);
  return ((await r.json()) as { id: string }).id;
};

test("I1 a I3: cadastra, busca, filtra, edita e exclui Itens; a contagem da Empresa acompanha", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-itens@e2e.teste");
  const empresaId = await cadastrarEmpresaPelaApi(page, CNPJS_DA_FONTE.ativo);
  const itens = `/empresas/${empresaId}/itens`;

  // Sem Itens: estado vazio com a ação seguinte.
  await abrir(page, itens);
  await expect(
    page.getByRole("heading", { name: "Esta Empresa atendida ainda não tem Itens" }),
  ).toBeVisible();
  await expect(page.getByText("A Classificação ainda é ilustrativa").first()).toBeVisible();

  // I3: o NCM errado é barrado na tela; o certo grava e volta à lista.
  await page.getByRole("button", { name: /^Novo Item/ }).click();
  await expect(page).toHaveURL(`${itens}/novo`);
  await hidratada(page);
  await page.getByLabel("Descrição").fill("Caixa de papelão ondulado");
  await page.getByLabel("NCM").fill("123");
  await page.getByRole("button", { name: "Salvar Item" }).click();
  await expect(page.getByText("O NCM tem 8 dígitos")).toBeVisible();
  await semViolacoes(page);
  await page.getByLabel("NCM").fill("4819.10.00");
  await page.getByRole("button", { name: "Salvar Item" }).click();
  await expect(page).toHaveURL(itens);
  await expect(page.getByRole("row", { name: /Caixa de papelão ondulado/ })).toContainText(
    "4819.10.00",
  );

  // Mais dois Itens, sem NCM, pela API (mais rápido que a tela quando o teste é de outra coisa).
  for (const descricao of ["Filme de polietileno", "Serviço de consultoria"]) {
    const r = await page
      .context()
      .request.post(`${URL_API}/empresas-atendidas/${empresaId}/itens`, {
        headers: { origin: URL_WEB },
        data: {
          descricao,
          tipo: descricao.startsWith("Serviço") ? "servico" : "mercadoria",
          unidade: "UN",
        },
      });
    expect(r.status()).toBe(201);
  }
  await abrir(page, itens);
  await expect(page.getByRole("row")).toHaveCount(4); // cabeçalho e três Itens
  await expect(page.getByText(/3 Itens/).first()).toBeVisible();

  // Busca por descrição (sem acento) e por NCM; a contagem dos filtros ignora a busca.
  await abrir(page, `${itens}?q=servico`);
  await expect(page.getByRole("row", { name: /Serviço de consultoria/ })).toBeVisible();
  await expect(page.getByRole("row", { name: /Caixa/ })).toHaveCount(0);
  await abrir(page, `${itens}?q=4819`);
  await expect(page.getByRole("row", { name: /Caixa de papelão/ })).toBeVisible();
  await abrir(page, `${itens}?q=nada-parecido`);
  await expect(page.getByRole("heading", { name: "Nenhum Item neste filtro" })).toBeVisible();

  // Filtro por estado: todos estão sem Classificação por enquanto.
  await abrir(page, `${itens}?estado=sem-classificacao`);
  await expect(page.getByRole("row")).toHaveCount(4);
  await abrir(page, `${itens}?estado=confirmada`);
  await expect(page.getByRole("heading", { name: "Nenhum Item neste filtro" })).toBeVisible();
  await semViolacoes(page);

  // A Empresa mostra a contagem real no cabeçalho e na lista de Empresas.
  await abrir(page, `/empresas/${empresaId}`);
  await expect(page.getByRole("link", { name: /^Itens/ }).first()).toContainText("3");
  await abrir(page, "/empresas");
  await expect(page.getByRole("row", { name: /Itens Exemplo/ })).toContainText("3");

  // I1 com painel (mestre-detalhe): abre o Item, edita e exclui.
  await abrir(page, itens);
  await page.getByRole("link", { name: "Caixa de papelão ondulado" }).click();
  await expect(page).toHaveURL(/[?&]item=[0-9a-f-]{36}/);
  await page.getByRole("button", { name: "Editar Item" }).click();
  await page.getByLabel("Descrição").fill("Caixa de papelão 40x30");
  await page.getByLabel("NCM").fill("12");
  await page.getByRole("button", { name: "Salvar Item" }).click();
  await expect(page.getByText("O NCM tem 8 dígitos")).toBeVisible();
  await page.getByLabel("NCM").fill("48191000");
  await page.getByRole("button", { name: "Salvar Item" }).click();
  await expect(page.getByRole("heading", { name: "Caixa de papelão 40x30" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Caixa de papelão 40x30/ })).toBeVisible();

  // Excluir, pelo teclado, desfaz por alguns segundos, sem diálogo (7.5): a linha sai, o foco volta à
  // lista e a API só apaga depois da janela; Desfazer a impede.
  const itemId = new URL(page.url()).searchParams.get("item") as string;
  const existe = async () =>
    (
      await page.context().request.get(`${URL_API}/empresas-atendidas/${empresaId}/itens/${itemId}`)
    ).status();
  await page.getByRole("button", { name: "Excluir Item" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Excluímos Caixa de papelão 40x30")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Caixa de papelão/ })).toHaveCount(0);
  await expect(page.locator("tbody a").first()).toBeFocused();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("row", { name: /Caixa de papelão 40x30/ })).toBeVisible();
  await page.waitForTimeout(9000); // passa a janela: o que foi desfeito nunca chegou à API
  expect(await existe()).toBe(200);

  // I2: a mesma informação na página inteira; excluir tem a mesma janela de Desfazer e depois volta à lista.
  await abrir(page, `${itens}/${itemId}`);
  await expect(
    page.getByRole("heading", { name: "Caixa de papelão 40x30", exact: true }),
  ).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("button", { name: "Excluir Item" }).click();
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeFocused();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("button", { name: "Excluir Item" })).toBeVisible();
  await page.getByRole("button", { name: "Excluir Item" }).click();
  await expect(page).toHaveURL(itens, { timeout: 15_000 });
  await expect(page.getByRole("row", { name: /Caixa de papelão/ })).toHaveCount(0);
  await expect(page.getByRole("row")).toHaveCount(3);
  expect(await existe()).toBe(404);
});

test("Item de outra Conta e de outra Empresa atendida é 404", async ({ browser }) => {
  const dona = await entrarComo(browser, "contador-itens-dona@e2e.teste");
  const intrusa = await entrarComo(browser, "contador-itens-intrusa@e2e.teste");
  const empresaId = await cadastrarEmpresaPelaApi(dona.page, CNPJS_DA_FONTE.outroAtivo);
  const r = await dona.page
    .context()
    .request.post(`${URL_API}/empresas-atendidas/${empresaId}/itens`, {
      headers: { origin: URL_WEB },
      data: { descricao: "Item da dona", tipo: "mercadoria", unidade: "UN" },
    });
  const itemId = ((await r.json()) as { id: string }).id;

  for (const url of [
    `/empresas/${empresaId}/itens`,
    `/empresas/${empresaId}/itens/${itemId}`,
    `/empresas/${empresaId}/itens/novo`,
  ]) {
    expect((await intrusa.page.goto(url))?.status()).toBe(404);
    expect((await dona.page.goto(url))?.status()).toBe(200);
  }
});
