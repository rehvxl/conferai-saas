import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { PORTA_DA_WEB_SEM_API } from "./e2e-preparar";

// Telas de tabelas (T1 a T4) contra a API real, com Postgres de teste e a carga inicial da Versão oficial
// (`e2e-preparar.ts`). Os dados são os da Receita: confira pelo que é estável (NCM de leite UHT, cClassTrib
// 200003), não por contagens.
const abrir = async (page: Page, url: string, base?: string) => {
  await page.goto(base ? `${base}${url}` : url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // O React marca os nós que hidratou: antes disso a busca na URL e os cliques não têm manipulador.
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

test.describe("T1 índice das tabelas", () => {
  test("mostra a Versão vigente e o total real de cada tabela", async ({ page }) => {
    await abrir(page, "/tabelas");
    await expect(page.getByRole("heading", { name: "Tabelas oficiais" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      /Versão 00, \d{2}\/\d{2}\/\d{4}/,
    );
    const ncm = page.getByRole("row", { name: /NCM/ });
    await expect(ncm).toContainText(/\d\.\d{3}/); // total real, com ponto de milhar
    await expect(page.getByRole("row", { name: /Alíquotas/ })).toContainText("Dados ilustrativos");
  });
});

test.describe("T2 busca numa tabela", () => {
  test("a busca vive na URL, mantém o foco e filtra pela descrição", async ({ page }) => {
    await abrir(page, "/tabelas/ncm");
    const busca = page.getByLabel(/Buscar/);
    await busca.fill("leite uht");
    await expect(page).toHaveURL(/[?&]q=leite(\+|%20)uht/);
    await expect(page.getByRole("link", { name: "0401.10.10" })).toBeVisible();
    await expect(page.getByText("Leite UHT (Ultra High Temperature)").first()).toBeVisible();
    await expect(busca).toBeFocused();
  });

  test("busca por código aceita pontos", async ({ page }) => {
    await abrir(page, "/tabelas/ncm?q=0401.10");
    await expect(page.getByRole("link", { name: "0401.10.10" })).toBeVisible();
    await expect(page.getByRole("link", { name: "0401.10.90" })).toBeVisible();
  });

  test("sem resultado diz que não achou e oferece limpar a busca", async ({ page }) => {
    await abrir(page, "/tabelas/ncm?q=zzzzqqqq");
    await expect(page.getByText("Nenhum código encontrado").first()).toBeVisible();
    await page.getByRole("button", { name: "Limpar a busca" }).click();
    await expect(page).not.toHaveURL(/q=/);
    await expect(page.getByRole("link", { name: /^\d{4}\.\d{2}\.\d{2}$/ }).first()).toBeVisible();
  });

  test("a página vem da URL", async ({ page }) => {
    await abrir(page, "/tabelas/nbs?pagina=2");
    await expect(page.getByRole("navigation", { name: "Paginação" })).toContainText(/Página 2 de/);
  });

  test("data fora do intervalo avisa; data com Versão resolve para ela na URL", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/ncm?em=2020-01-01");
    await expect(page.getByText("Não há Versão das tabelas em 01/01/2020").first()).toBeVisible();
    await page.goto("/tabelas/ncm?em=2099-01-01");
    await expect(page).toHaveURL(/[?&]versao=[0-9a-f-]{36}/);
    await expect(page).not.toHaveURL(/em=/);
  });

  test("CST lista os códigos sem link: não tem detalhe", async ({ page }) => {
    await abrir(page, "/tabelas/cst");
    await expect(page.getByRole("row", { name: /Tributação integral/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "000", exact: true })).toHaveCount(0);
  });
});

test.describe("T3 detalhe com fundamentação legal", () => {
  test("NCM traz as classificações vinculadas, cada uma com a sua fundamentação", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/ncm");
    await page.getByLabel(/Buscar/).fill("04011010");
    await page.getByRole("link", { name: "0401.10.10" }).click();
    await expect(page).toHaveURL(/\/tabelas\/ncm\/04011010\?versao=[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NCM 0401.10.10");
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      "Versão 00",
    );
    const vinculos = page.getByRole("region", { name: "cClassTrib vinculados" });
    await expect(vinculos).toContainText("Art. 125");
    await expect(vinculos.getByRole("link", { name: "200003" }).first()).toBeVisible();
  });

  test("cClassTrib traz fundamentação legal, CST e alíquotas", async ({ page }) => {
    await abrir(page, "/tabelas/cclasstrib/200003");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("cClassTrib 200003");
    const bloco = page.getByRole("group", { name: "Rastreabilidade do resultado" });
    await expect(bloco).toContainText("Fundamentação legal");
    await expect(bloco).toContainText("Art. 409, § 2º");
    await expect(page.getByRole("region", { name: "Regras associadas" })).toContainText("CST");
    await expect(page.getByRole("link", { name: /Voltar para a tabela cClassTrib/ })).toBeVisible();
  });

  test("código que não existe na Versão cai em não encontrado", async ({ page }) => {
    await page.goto("/tabelas/ncm/99999999");
    await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  });

  test("CST não tem detalhe", async ({ page }) => {
    await page.goto("/tabelas/cst/000");
    await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  });
});

test.describe("T4 Versões das tabelas", () => {
  test("lista a Versão guardada com a data e o código da Receita", async ({ page }) => {
    await abrir(page, "/tabelas/versoes");
    const linha = page.getByRole("row", { name: /Versão 00/ });
    await expect(linha).toContainText("Vigente");
    await expect(linha).toContainText(/\d{2}\/\d{2}\/\d{4}/);
    await expect(linha).toContainText(/V\d{4}/);
    await linha.getByRole("link", { name: /Consultar as tabelas/ }).click();
    await expect(page).toHaveURL(/\/tabelas\?versao=[0-9a-f-]{36}/);
  });
});

test.describe("erro de verdade: a API não responde", () => {
  const base = `http://localhost:${PORTA_DA_WEB_SEM_API}`;
  for (const [rota, titulo] of [
    ["/tabelas", "Não foi possível carregar as tabelas"],
    ["/tabelas/ncm", "Não foi possível carregar os códigos"],
    ["/tabelas/ncm/04011010", "Não foi possível carregar o código"],
    ["/tabelas/versoes", "Não foi possível carregar as Versões"],
  ] as const) {
    test(`${rota} diz o que houve e oferece tentar de novo`, async ({ page }) => {
      await abrir(page, rota, base);
      await expect(page.getByText(titulo)).toBeVisible();
      await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
      await semViolacoes(page);
    });
  }
});

// axe nas telas com dados reais (texto longo, tabelas largas), nos dois temas e no celular.
for (const [tema, colorScheme] of [
  ["claro", "light"],
  ["escuro", "dark"],
] as const) {
  test.describe(`axe, ${tema}`, () => {
    test.use({ colorScheme });
    for (const rota of [
      "/tabelas",
      "/tabelas/ncm?q=leite",
      "/tabelas/ncm?q=zzzzqqqq",
      "/tabelas/ncm/04011010",
      "/tabelas/cclasstrib/200003",
      "/tabelas/versoes",
    ]) {
      test(rota, async ({ page }) => {
        await abrir(page, rota);
        await semViolacoes(page);
      });
    }
    test("celular: /tabelas/ncm/04011010", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await abrir(page, "/tabelas/ncm/04011010");
      await semViolacoes(page);
    });
  });
}
