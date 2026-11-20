import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Importação de Itens por planilha (I4 e I5) contra a pilha real: Postgres de teste, API e web.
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
      razaoSocial: "Importação Exemplo Ltda",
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

const planilha = (nome: string, linhas: string[]) => ({
  name: nome,
  mimeType: "text/csv",
  buffer: Buffer.from(linhas.join("\n")),
});

test("I4 e I5: importa a planilha, mostra o relatório por linha e exporta as rejeitadas", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-importacao@e2e.teste");
  const empresaId = await cadastrarEmpresaPelaApi(page, CNPJS_DA_FONTE.ativo);
  const itens = `/empresas/${empresaId}/itens`;
  // Um Item já no catálogo: a mesma linha na planilha é rejeitada como duplicada.
  const existente = await page
    .context()
    .request.post(`${URL_API}/empresas-atendidas/${empresaId}/itens`, {
      headers: { origin: URL_WEB },
      data: {
        descricao: "Caixa de papelão ondulado",
        tipo: "mercadoria",
        codigo: "48191000",
        unidade: "UN",
      },
    });
  expect(existente.status()).toBe(201);

  // I1 leva à importação.
  await abrir(page, itens);
  await page.getByRole("button", { name: /^Importar planilha/ }).click();
  await expect(page).toHaveURL(`${itens}/importar`);
  await hidratada(page);
  await expect(page.getByText("Até 2 MB e 5.000 linhas.")).toBeVisible();

  // Passo 1: o arquivo é lido e as colunas são reconhecidas pelo cabeçalho.
  await page
    .getByLabel("Planilha de Itens")
    .setInputFiles(
      planilha("itens.csv", [
        "Descrição do produto;NCM;Unidade;Preço",
        "Caixa de papelão ondulado;4819.10.00;UN;10",
        "Fita adesiva 48 mm;3919.10.20;RL;4,2",
        "Consultoria tributária;1.1506.11.00;HR;200",
        ";48191000;UN;1",
      ]),
    );
  await expect(page.getByRole("heading", { name: "2. Mapeamento de colunas" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Descrição do produto" })).toContainText(
    "Descrição (obrigatória)",
  );
  await expect(page.getByRole("combobox", { name: "NCM", exact: true })).toContainText(
    "NCM ou NBS",
  );
  await expect(page.getByRole("combobox", { name: "Preço" })).toContainText("Ignorar esta coluna");
  await expect(page.getByText("Prévia das 4 primeiras linhas")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Fita adesiva 48 mm" })).toBeVisible();
  await semViolacoes(page);

  // Passo 3: importa; a tela segue para o resultado, que tem URL própria.
  await page.getByRole("button", { name: "Importar 4 linhas" }).click();
  await expect(page).toHaveURL(/\/itens\/importar\/[^/]+$/);
  const resultado = page.url();
  await expect(page.getByRole("heading", { name: "Resultado da importação" })).toBeVisible();
  const resumo = page.locator("dl");
  await expect(resumo).toContainText("itens.csv");
  await expect(
    resumo.getByText("Linhas lidas").locator("xpath=following-sibling::dd[1]"),
  ).toHaveText("4");
  await expect(
    resumo.getByText("Linhas aceitas").locator("xpath=following-sibling::dd[1]"),
  ).toHaveText("2");
  await expect(
    resumo.getByText("Linhas rejeitadas").locator("xpath=following-sibling::dd[1]"),
  ).toHaveText("2");
  await expect(page.getByRole("row", { name: /^2 / })).toContainText(
    "Já existe no catálogo, com a mesma descrição e o mesmo NCM ou NBS.",
  );
  await expect(page.getByRole("row", { name: /^5 / })).toContainText("Informe a descrição do Item");
  await expect(page.getByRole("row", { name: /^5 / })).toContainText("| 48191000 | UN | 1");
  await semViolacoes(page);

  // O resultado continua acessível depois de sair da tela.
  await abrir(page, itens);
  await abrir(page, resultado);
  await expect(page.getByRole("row", { name: /^5 / })).toBeVisible();

  // Exporta as rejeitadas para corrigir a planilha.
  const baixando = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exportar linhas rejeitadas" }).click();
  const arquivo = await (await baixando).path();
  const csv = (await readFile(arquivo, "utf8")).replace(/^﻿/, "");
  expect(csv.split("\r\n")[0]).toBe("Linha;Motivo;Descrição do produto;NCM;Unidade;Preço");
  expect(csv).toContain("5;Informe a descrição do Item;;48191000;UN;1");

  // Aceitas: os Itens já estão no catálogo, sem Classificação.
  await page.getByRole("link", { name: /^Aceitas/ }).click();
  await expect(page).toHaveURL(/situacao=aceitas/);
  await page.getByRole("link", { name: "Ver os Itens sem Classificação" }).click();
  await expect(page.getByRole("row", { name: /Fita adesiva 48 mm/ })).toContainText("3919.10.20");
  await expect(page.getByRole("row", { name: /Consultoria tributária/ })).toContainText(
    "1.1506.11.00",
  );
  await expect(page.getByRole("row")).toHaveCount(4); // cabeçalho, o existente e os dois importados

  // A contagem da Empresa acompanha.
  await abrir(page, `/empresas/${empresaId}`);
  await expect(page.getByRole("link", { name: /^Itens/ }).first()).toContainText("3");
});

test("I4: recusa arquivo fora de CSV e XLSX, planilha vazia e coluna sem descrição", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-importacao-erros@e2e.teste");
  const empresaId = await cadastrarEmpresaPelaApi(page, CNPJS_DA_FONTE.ativo);
  await abrir(page, `/empresas/${empresaId}/itens/importar`);
  const arquivo = page.getByLabel("Planilha de Itens");

  await arquivo.setInputFiles({
    name: "nota.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF"),
  });
  await expect(page.getByText("O arquivo não é CSV nem XLSX.")).toBeVisible();

  await arquivo.setInputFiles(planilha("vazia.csv", ["Descrição;NCM"]));
  await expect(page.getByText("A planilha não tem linhas de dados")).toBeVisible();
  await expect(page.getByRole("heading", { name: "2. Mapeamento de colunas" })).toHaveCount(0);
  await semViolacoes(page);

  // Cabeçalho sem nome conhecido: nada é sugerido, e importar exige escolher a descrição.
  await arquivo.setInputFiles(planilha("texto.csv", ["Texto,Outra", "Caixa,1", "Fita,2"]));
  await expect(page.getByRole("combobox", { name: "Texto" })).toContainText("Ignorar esta coluna");
  await page.getByRole("button", { name: "Importar 2 linhas" }).click();
  await expect(page.getByText("Falta mapear a descrição")).toBeVisible();
  await expect(page).toHaveURL(/\/itens\/importar$/);
  await page.getByRole("combobox", { name: "Texto" }).click();
  await page.getByRole("option", { name: "Descrição (obrigatória)" }).click();
  await page.getByRole("button", { name: "Importar 2 linhas" }).click();
  await expect(page).toHaveURL(/\/itens\/importar\/[^/]+$/);
  await expect(page.getByText("Nenhuma linha rejeitada")).toBeVisible();
});

test("o resultado da importação de outra Conta é 404", async ({ browser }) => {
  const dona = await entrarComo(browser, "contador-importacao-dona@e2e.teste");
  const intrusa = await entrarComo(browser, "contador-importacao-intrusa@e2e.teste");
  const empresaId = await cadastrarEmpresaPelaApi(dona.page, CNPJS_DA_FONTE.outroAtivo);
  const r = await dona.page
    .context()
    .request.post(`${URL_API}/empresas-atendidas/${empresaId}/importacoes`, {
      headers: { origin: URL_WEB },
      multipart: {
        arquivo: {
          name: "itens.csv",
          mimeType: "text/csv",
          buffer: Buffer.from("Descrição\nCaixa"),
        },
        colunaDescricao: "0",
      },
    });
  expect(r.status()).toBe(201);
  const importacaoId = ((await r.json()) as { id: string }).id;

  for (const url of [
    `/empresas/${empresaId}/itens/importar/${importacaoId}`,
    `/empresas/${empresaId}/itens/importar/${importacaoId}/rejeitadas`,
    `/empresas/${empresaId}/itens/importar`,
  ]) {
    expect((await intrusa.page.goto(url))?.status()).toBe(404);
  }
  expect(
    (await dona.page.goto(`/empresas/${empresaId}/itens/importar/${importacaoId}`))?.status(),
  ).toBe(200);
});
