import { expect, type Page, test } from "@playwright/test";
import { hidratada, semViolacoes } from "./e2e-apoio";
import { PORTA_DA_WEB_SEM_API } from "./e2e-portas";

// Simples Nacional (T7) contra a API real, com Postgres de teste e a carga inicial da Versão oficial (as 15
// Atividades e as tabelas do Simples vêm do mesmo banco da Receita). As vigências do Simples na reforma
// começam em 2027-01-01: as consultas usam uma data depois disso.
const EM = "2027-03-10";
const AVISO = "Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta";

// `tabelas/loading.tsx` faz o Next transmitir a tela e deixar, por instantes, uma cópia oculta fora de #conteudo.
const conteudoDe = (page: Page) => page.locator("#conteudo");

const abrir = async (page: Page, url: string, base = "") => {
  await page.goto(`${base}${url}`, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await hidratada(page);
};

test.describe("T7 Atividades do Simples Nacional", () => {
  test("lista as Atividades da Receita na data, com o aviso do PGDAS-D antes de qualquer dado", async ({
    page,
  }) => {
    await abrir(page, `/tabelas/simples-nacional?em=${EM}`);
    const conteudo = conteudoDe(page);
    const aviso = conteudo.getByText(AVISO);
    await expect(aviso).toBeVisible();
    await expect(conteudo.getByText(/não é calculada aqui: continua no PGDAS-D/)).toBeVisible();
    const tabela = conteudo.getByRole("table");
    await expect(tabela.getByRole("row")).toHaveCount(16); // cabeçalho e as 15 Atividades
    await expect(tabela).toContainText("Revenda de mercadorias");
    await expect(tabela).toContainText("Operações não Tributáveis");
    const alturaAviso = (await aviso.boundingBox())?.y ?? 0;
    const alturaTabela = (await tabela.boundingBox())?.y ?? 0;
    expect(alturaAviso).toBeLessThan(alturaTabela);
  });

  test("antes da vigência do Simples não há Atividade e a tela diz isso", async ({ page }) => {
    await abrir(page, "/tabelas/simples-nacional?em=2026-12-31");
    await expect(page.getByText("Nenhuma Atividade vigente nesta data").first()).toBeVisible();
    await expect(conteudoDe(page).getByText(AVISO)).toBeVisible();
  });

  test("a busca e o filtro de anexo vivem na URL", async ({ page }) => {
    await abrir(page, `/tabelas/simples-nacional?em=${EM}`);
    const conteudo = conteudoDe(page);
    await conteudo.getByLabel(/Buscar/).fill("construcao civil");
    await expect(page).toHaveURL(/q=construcao(\+|%20)civil/);
    await expect(conteudo.getByRole("row")).toHaveCount(3); // cabeçalho e as Atividades 12 e 13
    await conteudo.getByLabel(/Buscar/).fill("zzzzqqqq");
    await expect(conteudo.getByText("Nenhuma Atividade encontrada")).toBeVisible();
    await conteudo.getByText("Limpar os filtros").click();
    await expect(page).not.toHaveURL(/q=/);
    await abrir(page, `/tabelas/simples-nacional?em=${EM}&anexo=IV`);
    await expect(conteudoDe(page).getByRole("row")).toHaveCount(3); // Atividades 13 e 14
  });

  test("data antes da primeira Versão diz o intervalo e mantém o aviso", async ({ page }) => {
    await abrir(page, "/tabelas/simples-nacional?em=2026-01-15");
    await expect(page.getByText("Não há Versão das tabelas em 15/01/2026").first()).toBeVisible();
    await expect(conteudoDe(page).getByText(AVISO)).toBeVisible();
  });

  test("consulta por data pelo formulário da tela", async ({ page }) => {
    await abrir(page, "/tabelas/simples-nacional");
    await conteudoDe(page).getByLabel("Consultar como era em").fill(EM);
    await conteudoDe(page).getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`em=${EM}`));
    await expect(conteudoDe(page).getByText("Revenda de mercadorias").first()).toBeVisible();
  });
});

test.describe("T7 Classificação na data", () => {
  test("mostra o efeito da Classificação na receita bruta e o que ainda não está implementado", async ({
    page,
  }) => {
    await abrir(page, `/tabelas/simples-nacional?em=${EM}`);
    await conteudoDe(page).getByLabel("cClassTrib", { exact: true }).fill("000001");
    await conteudoDe(page).getByRole("button", { name: "Consultar Classificação" }).click();
    await expect(page).toHaveURL(/classificacao=000001/);
    await expect(conteudoDe(page).getByText(/Receita bruta - interna/)).toBeVisible();
    await expect(conteudoDe(page).getByText("Compõe a receita bruta")).toBeVisible();
  });

  test("Classificação inexistente na data é dita, não escondida", async ({ page }) => {
    await abrir(page, `/tabelas/simples-nacional?em=${EM}&classificacao=999999`);
    await expect(
      conteudoDe(page).getByText("A Classificação 999999 não está vigente nesta data"),
    ).toBeVisible();
  });
});

test.describe("T7 Simulação", () => {
  test("simula CBS e IBS pelas alíquotas informadas e mantém o PGDAS-D como não coberto", async ({
    page,
  }) => {
    await abrir(page, `/tabelas/simples-nacional?em=${EM}`);
    await conteudoDe(page).getByLabel("Alíquota efetiva de CBS (%)").fill("1,1612");
    await conteudoDe(page).getByLabel("Alíquota efetiva de IBS (%)").fill("0,0129");
    await conteudoDe(page).getByRole("button", { name: "Simular" }).click();
    await expect(page).toHaveURL(/pcbs=1%2C1612/);
    const conteudo = conteudoDe(page);
    await expect(conteudo.getByText("CBS devida")).toBeVisible();
    await expect(conteudo.getByText("R$ 11,61", { exact: true })).toBeVisible();
    await expect(conteudo.getByText("R$ 0,13", { exact: true })).toBeVisible();
    await expect(conteudo.getByText("Não coberto")).toBeVisible();
    await expect(conteudo.getByText("Não calculado")).toBeVisible();
    await expect(conteudo.getByText("Memória de cálculo")).toBeVisible();
    // A Versão e a Classificação aplicadas ficam junto do resultado.
    await expect(conteudo.getByText("Classificação aplicada")).toBeVisible();
    await semViolacoes(page);
  });

  test("dado inválido não é calculado e mostra o código da Receita", async ({ page }) => {
    await abrir(
      page,
      `/tabelas/simples-nacional?em=${EM}&atividade=01&cclasstrib=000001&valor=abc&pcbs=1,1612&pibs=0,0129`,
    );
    const conteudo = conteudoDe(page);
    await expect(conteudo.getByText("O Item não foi calculado")).toBeVisible();
    await expect(conteudo.getByText("VSN-002")).toBeVisible();
    await expect(conteudo.getByText("CBS devida")).toHaveCount(0);
  });

  test("Atividade não tributável não é calculada e diz o motivo", async ({ page }) => {
    await abrir(
      page,
      `/tabelas/simples-nacional?em=${EM}&atividade=90&cclasstrib=000001&valor=1000,00&pcbs=1,1612&pibs=0,0129`,
    );
    const conteudo = conteudoDe(page);
    await expect(conteudo.getByText(/não foi calculado|não foi feita/i).first()).toBeVisible();
    await expect(conteudo.getByText("R$ 11,61")).toHaveCount(0);
  });
});

for (const [tema, colorScheme] of [
  ["claro", "light"],
  ["escuro", "dark"],
] as const) {
  test.describe(`axe, ${tema}`, () => {
    test.use({ colorScheme });
    for (const rota of [
      `/tabelas/simples-nacional?em=${EM}`,
      `/tabelas/simples-nacional?em=${EM}&classificacao=000001`,
      `/tabelas/simples-nacional?em=${EM}&atividade=01&cclasstrib=000001&valor=1000,00&pcbs=1,1612&pibs=0,0129`,
      "/tabelas/simples-nacional?em=2026-01-15",
    ]) {
      test(rota, async ({ page }) => {
        await abrir(page, rota);
        await semViolacoes(page);
      });
    }
    test("celular", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await abrir(page, `/tabelas/simples-nacional?em=${EM}`);
      await semViolacoes(page);
    });
  });
}

test("API fora do ar: diz o que houve e oferece tentar de novo", async ({ page }) => {
  await abrir(page, "/tabelas/simples-nacional", `http://localhost:${PORTA_DA_WEB_SEM_API}`);
  await expect(page.getByText("Não foi possível carregar o Simples Nacional")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await semViolacoes(page);
});
