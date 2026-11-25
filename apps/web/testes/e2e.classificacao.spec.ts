import { expect, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Classificação por regra, confirmação e histórico (I1 e I2) contra a pilha real, com a Versão das tabelas
// oficial. 04011010 tem um só cClassTrib (200003): a regra responde. 21069090 tem três: não.
const NCM_UNICO = "04011010";
const NCM_AMBIGUO = "21069090";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
};

// O histórico é um <details>: abre só se estiver fechado.
const abrirHistorico = async (page: Page, eventos: number) => {
  const resumo = page.getByText(new RegExp(`^Histórico, ${eventos} evento`));
  await expect(resumo).toBeVisible();
  if (!(await resumo.evaluate((el) => (el.closest("details") as HTMLDetailsElement).open)))
    await resumo.click();
};

const pelaApi = async (page: Page, caminho: string, data: unknown) => {
  const r = await page.context().request.post(`${URL_API}${caminho}`, {
    headers: { origin: URL_WEB },
    data,
  });
  return r;
};

test("a regra sugere, o contador confirma, reabre e corrige; o histórico e a Versão ficam à vista", async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const { page } = await entrarComo(browser, "contador-classificacao@e2e.teste");
  const r = await pelaApi(page, "/empresas-atendidas", {
    cnpj: CNPJS_DA_FONTE.ativo,
    razaoSocial: "Classificação Exemplo Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Ribeirão Preto",
    uf: "SP",
    regime: "Lucro Real",
  });
  const empresaId = ((await r.json()) as { id: string }).id;
  const criar = async (descricao: string, codigo: string) =>
    (await (
      await pelaApi(page, `/empresas-atendidas/${empresaId}/itens`, {
        descricao,
        tipo: "mercadoria",
        codigo,
        unidade: "UN",
      })
    ).json()) as { id: string; estado: string };
  const leite = await criar("Leite integral", NCM_UNICO);
  const preparacao = await criar("Preparação alimentícia", NCM_AMBIGUO);
  expect(leite.estado).toBe("sugerida");
  expect(preparacao.estado).toBe("sem-classificacao");
  const itens = `/empresas/${empresaId}/itens`;

  // I1: o selo e a origem vêm da API, a contagem e o filtro por estado também.
  await abrir(page, itens);
  const linhaDoLeite = page.getByRole("row", { name: /Leite integral/ });
  await expect(linhaDoLeite).toContainText("Sugerida");
  await expect(linhaDoLeite).toContainText("por regra");
  await expect(linhaDoLeite).toContainText("200003");
  await expect(page.getByRole("row", { name: /Preparação alimentícia/ })).toContainText(
    "Sem Classificação",
  );
  await abrir(page, `${itens}?estado=sugerida`);
  await expect(page.getByRole("row")).toHaveCount(2); // cabeçalho e o Leite
  await abrir(page, `${itens}?estado=confirmada`);
  await expect(page.getByRole("heading", { name: "Nenhum Item neste filtro" })).toBeVisible();

  // Painel do Item: rastreabilidade (Versão e base legal), aviso de responsabilidade e a decisão.
  await abrir(page, itens);
  await page.getByRole("link", { name: "Leite integral" }).click();
  const painel = page.getByRole("group", { name: "Rastreabilidade do resultado" });
  await expect(painel).toContainText("Versão das tabelas");
  await expect(painel).toContainText(/Versão 0\d/);
  // O banco do e2e não carrega o corpus legal: a citação mostra o artigo da tabela e diz que o texto não está
  // no corpus, em vez de repetir o rótulo entre aspas (#114).
  const citacao = page.locator("figure").filter({ hasText: /Art\./ }).first();
  await expect(citacao).toContainText("não está no corpus legal do Conferai");
  await expect(page.getByText(/a responsabilidade por ela são do\s+profissional/)).toBeVisible();
  await semViolacoes(page);

  // Corrigir antes de confirmar: cClassTrib inexistente é recusado com a razão; um que existe é aceito e o
  // CST passa a ser o da tabela.
  await page.getByRole("button", { name: /^Corrigir/ }).click();
  await page.getByLabel("cClassTrib").fill("999999");
  await page.getByRole("button", { name: "Salvar correção" }).click();
  await expect(page.getByText("Não foi possível atualizar a Classificação")).toBeVisible();
  await page.getByRole("button", { name: /^Corrigir/ }).click();
  await page.getByLabel("cClassTrib").fill("200033");
  await page.getByRole("button", { name: "Salvar correção" }).click();
  await abrirHistorico(page, 2);
  await expect(page.getByText("corrigida pelo contador")).toBeVisible();

  // Confirmar só vale no Item aberto: registra a Conta e a data; o selo muda e a lista acompanha.
  await page.getByRole("button", { name: /^Confirmar Classificação/ }).click();
  await expect(page.getByRole("button", { name: /^Reabrir/ })).toBeVisible();
  await expect(page.getByText("Confirmada").first()).toBeVisible();
  await expect(page.getByText("contador-classificacao@e2e.teste").first()).toBeVisible();
  await semViolacoes(page);

  // O histórico de decisões não se apaga: não há "Excluir Item" e a API recusa com a explicação.
  await expect(page.getByRole("button", { name: "Excluir Item" })).toHaveCount(0);
  await expect(page.getByText(/o\s+histórico não se apaga/).first()).toBeVisible();
  const itemId = leite.id;
  const exclusao = await page
    .context()
    .request.delete(`${URL_API}/empresas-atendidas/${empresaId}/itens/${itemId}`, {
      headers: { origin: URL_WEB },
    });
  expect(exclusao.status()).toBe(409);

  // Reabrir volta a sugerida; o histórico mostra todos os atos com a Versão das tabelas.
  await page.getByRole("button", { name: /^Reabrir/ }).click();
  await expect(page.getByRole("button", { name: /^Confirmar Classificação/ })).toBeVisible();
  await abrirHistorico(page, 4);
  await expect(page.getByText("reaberta, volta a sugerida")).toBeVisible();
  await expect(page.getByText("sugerida por regra")).toBeVisible();

  // I2, a página inteira, mostra a mesma informação.
  await abrir(page, `${itens}/${itemId}`);
  await expect(page.getByRole("button", { name: /^Confirmar Classificação/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toBeVisible();
  await semViolacoes(page);

  // Sem resposta única, pedir dispara a IA e a sugestão aparece no painel (com origem IA).
  await abrir(page, `${itens}?item=${preparacao.id}`);
  await page.getByRole("button", { name: /^Pedir Classificação/ }).click();
  await expect(page.getByRole("button", { name: /^Confirmar Classificação/ })).toBeVisible({
    timeout: 45_000,
  });
  await expect(page.getByText(/por IA/).first()).toBeVisible();
  await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
    "IA",
  );
  await expect(page.getByText(/Justificativa, confiança/)).toBeVisible();
  await semViolacoes(page);
});

test("Classificação de Item de outra Conta é 404", async ({ browser }) => {
  const dona = await entrarComo(browser, "contador-classificacao-dona@e2e.teste");
  const intrusa = await entrarComo(browser, "contador-classificacao-intrusa@e2e.teste");
  const r = await pelaApi(dona.page, "/empresas-atendidas", {
    cnpj: CNPJS_DA_FONTE.outroAtivo,
    razaoSocial: "Dona Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Ribeirão Preto",
    uf: "SP",
    regime: "Lucro Real",
  });
  const empresaId = ((await r.json()) as { id: string }).id;
  const item = (await (
    await pelaApi(dona.page, `/empresas-atendidas/${empresaId}/itens`, {
      descricao: "Item da dona",
      tipo: "mercadoria",
      codigo: NCM_UNICO,
      unidade: "UN",
    })
  ).json()) as { id: string };

  expect((await intrusa.page.goto(`/empresas/${empresaId}/itens/${item.id}`))?.status()).toBe(404);
  const direto = await intrusa.page
    .context()
    .request.post(
      `${URL_API}/empresas-atendidas/${empresaId}/itens/${item.id}/classificacao/confirmar`,
      {
        headers: { origin: URL_WEB },
      },
    );
  expect(direto.status()).toBe(404);
});
