import { expect, type Locator, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Classificar todos os Itens sem Classificação (I1, padrão 7.3) e Classificação avulsa (I6) contra a pilha
// real, com o worker e a IA simulada. 21069090 tem três cClassTrib (a regra não responde, vai à IA);
// 04011010 tem um só (200003: a regra responde).
const NCM_AMBIGUO = "21069090";
const NCM_UNICO = "04011010";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
};

const post = (page: Page, caminho: string, data: unknown) =>
  page.context().request.post(`${URL_API}${caminho}`, { headers: { origin: URL_WEB }, data });

const criarEmpresa = async (page: Page, cnpj: string, razaoSocial: string) =>
  (
    (await (
      await post(page, "/empresas-atendidas", {
        cnpj,
        razaoSocial,
        nomeFantasia: "",
        cnae: "4691-5/00",
        municipio: "Ribeirão Preto",
        uf: "SP",
        regime: "Lucro Real",
      })
    ).json()) as { id: string }
  ).id;

const criarItens = async (page: Page, empresaId: string, quantidade: number, ncm: string) => {
  for (let n = 1; n <= quantidade; n++)
    await post(page, `/empresas-atendidas/${empresaId}/itens`, {
      descricao: `Preparação alimentícia ${n}`,
      tipo: "mercadoria",
      codigo: ncm,
      unidade: "UN",
    });
};

const consumir = (contaId: string, usadas: number) =>
  sql(
    `insert into planos.consumo (conta_id, periodo, recurso, usadas)
     values ('${contaId}', date_trunc('month', now() at time zone 'America/Sao_Paulo')::date, 'classificacao', ${usadas})
     on conflict (conta_id, periodo, recurso) do update set usadas = ${usadas}`,
  );

const numeros = async (aviso: Locator) =>
  (await aviso.locator(".texto-numero").allTextContents()).map(Number);

test("I1: classificar todos mostra o progresso, avisa ao concluir e atualiza a lista", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const { page } = await entrarComo(browser, "contador-lote@e2e.teste");
  const empresaId = await criarEmpresa(page, CNPJS_DA_FONTE.ativo, "Lote Exemplo Ltda");
  const total = 10;
  await criarItens(page, empresaId, total, NCM_AMBIGUO);
  const itens = `/empresas/${empresaId}/itens`;

  await abrir(page, itens);
  await expect(page.getByRole("row", { name: /Preparação alimentícia 1 / })).toContainText(
    "Sem Classificação",
  );
  const botao = page.getByRole("button", { name: /^Classificar todos/ });
  await expect(botao).toBeEnabled();
  await botao.click();

  // Em andamento: faixa de progresso com a Versão das tabelas e a saída da tela; o botão fica desabilitado.
  const faixa = page.getByRole("progressbar", {
    name: /^Classificando os Itens sem Classificação/,
  });
  await expect(faixa).toBeVisible();
  await expect(botao).toBeDisabled();
  await expect(page.getByText(/Você pode sair desta tela/)).toBeVisible();
  await semViolacoes(page);

  // Concluída: resumo (sugeridos, a revisar, sem vaga, erros), toast de conclusão e lista atualizada.
  const resultado = page
    .getByRole("status")
    .filter({ hasText: "Classificação dos Itens concluída" });
  await expect(resultado.first()).toBeVisible({ timeout: 60_000 });
  const aviso = page
    .getByRole("status")
    .filter({ hasText: "sugeridos," })
    .filter({ hasText: "com erro" });
  const [sugeridos = 0, aRevisar = 0, semVaga = -1, erros = -1] = await numeros(aviso);
  expect(sugeridos + aRevisar).toBe(total);
  expect([semVaga, erros]).toEqual([0, 0]);
  await expect(
    page.locator(".texto-legenda", { hasText: `${total} Itens concluídos.` }),
  ).toBeVisible();
  await expect(faixa).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Preparação alimentícia 1 / })).not.toContainText(
    "Sem Classificação",
  );
  await expect(page.getByRole("row", { name: /Sem Classificação/ })).toHaveCount(0);
  await expect(botao).toBeDisabled(); // não sobrou Item sem Classificação
  await semViolacoes(page);
});

test("I1: classificar todos para ao atingir o limite do Plano e diz quantos faltam", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const { page, id } = await entrarComo(browser, "contador-lote-limite@e2e.teste");
  const empresaId = await criarEmpresa(page, CNPJS_DA_FONTE.outroAtivo, "Limite Exemplo SA");
  await criarItens(page, empresaId, 5, NCM_AMBIGUO);
  consumir(id, 18); // o Gratuito tem 20 por mês: cabem 2

  await abrir(page, `/empresas/${empresaId}/itens`);
  await page.getByRole("button", { name: /^Classificar todos/ }).click();
  const parada = page
    .getByRole("status")
    .filter({ hasText: "Paramos por falta de vaga no Plano: 3 Itens seguem sem Classificação" });
  await expect(parada).toBeVisible({ timeout: 60_000 });
  await expect(parada.getByRole("link", { name: "Ver Plano" })).toBeVisible();
  const [sugeridos = 0, aRevisar = 0] = await numeros(parada);
  expect(sugeridos + aRevisar).toBe(2);
  await expect(page.getByRole("row", { name: /Sem Classificação/ })).toHaveCount(3);
  // Limite atingido: o botão e o pedido ficam bloqueados, ler continua.
  await expect(page.getByRole("button", { name: /^Classificar todos/ })).toBeDisabled();
  await semViolacoes(page);
});

test("I6: a consulta avulsa classifica sem salvar, consome o Plano e deixa salvar como Item", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { page, id } = await entrarComo(browser, "contador-avulsa@e2e.teste");
  const empresaId = await criarEmpresa(page, CNPJS_DA_FONTE.ativo, "Avulsa Exemplo Ltda");

  await abrir(page, "/classificacao");
  await expect(page.getByText(/consome uma Classificação do mês e não salva nada/)).toBeVisible();
  await semViolacoes(page);

  // Descrição vazia: erro no campo, nada é cobrado.
  await page.getByRole("button", { name: /^Pedir Classificação/ }).click();
  await expect(page.getByText("Digite a descrição do Item para classificar.")).toBeVisible();

  // A tabela responde sozinha (regra): resultado com base legal, Versão das tabelas e aviso de responsabilidade.
  await page.getByLabel("Descrição").fill("Leite integral");
  await page.getByLabel("NCM").fill(NCM_UNICO);
  await page.getByRole("button", { name: /^Pedir Classificação/ }).click();
  const rastro = page.getByRole("group", { name: "Rastreabilidade do resultado" });
  await expect(rastro).toBeVisible({ timeout: 30_000 });
  await expect(rastro).toContainText(/Versão 0\d/);
  await expect(rastro).toContainText("Regra da tabela");
  // O banco do e2e não carrega o corpus legal: a citação mostra o artigo da tabela e diz que o texto não está
  // no corpus, em vez de repetir o rótulo entre aspas (#114).
  const citacao = page.locator("figure").filter({ hasText: /Art\./ }).first();
  await expect(citacao).toContainText("não está no corpus legal do Conferai");
  await expect(page.getByText(/a responsabilidade por ela são do\s+profissional/)).toBeVisible();
  await expect(page.getByText(/consumiu uma Classificação do Plano/)).toContainText(
    "1 de 20 no mês",
  );
  await expect(page.getByText(/e não ficou salva/)).toBeVisible();
  await semViolacoes(page);

  // Sem resposta única a IA sugere, e a sugestão pode vir marcada "a revisar".
  await page.getByLabel("Descrição").fill("Preparação alimentícia");
  await page.getByLabel("NCM").fill(NCM_AMBIGUO);
  await page.getByRole("button", { name: /^Pedir Classificação/ }).click();
  await expect(rastro).toContainText("IA", { timeout: 45_000 });
  await expect(page.getByText(/consumiu uma Classificação do Plano/)).toContainText(
    "2 de 20 no mês",
  );
  await expect(page.getByText(/Justificativa, confiança/)).toBeVisible();

  // Nada ficou salvo: a Empresa atendida segue sem Itens, e o uso do mês subiu duas vezes.
  const lista = (await (
    await page.context().request.get(`${URL_API}/empresas-atendidas/${empresaId}/itens`)
  ).json()) as { itens: unknown[] };
  expect(lista.itens).toHaveLength(0);
  expect(sql(`select usadas from planos.consumo where conta_id = '${id}'`)).toBe("2");

  // Salvar como Item cria o Item na Empresa escolhida e abre o painel dele.
  await page.getByRole("button", { name: "Salvar como Item" }).click();
  await page.waitForURL(new RegExp(`/empresas/${empresaId}/itens\\?item=`));
  await expect(page.getByRole("heading", { name: "Preparação alimentícia" }).first()).toBeVisible();
});

test("I6: com o limite do Plano atingido a consulta avulsa fica bloqueada e diz o consumo", async ({
  browser,
}) => {
  const { page, id } = await entrarComo(browser, "contador-avulsa-limite@e2e.teste");
  consumir(id, 20);
  await abrir(page, "/classificacao");
  await expect(
    page.getByText("Limite do Plano Gratuito atingido: 20 de 20 Classificações"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pedir Classificação/ })).toBeDisabled();
  await semViolacoes(page);
});
