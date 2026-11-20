import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Simulação de CBS, IBS e Imposto Seletivo (S1 a S5) contra a pilha real, com as tabelas oficiais. A Versão 01
// (a vigente) é plantada pelo `e2e-preparar`; a 00 serve de Versão antiga para refazer e comparar.
// O leite sai com alíquota zero (200003); o Item é corrigido para 000001 (tributado) para o resultado ter valor.
const NCM = "04011010";
const CCLASSTRIB = "000001";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
  // Com `loading.tsx` o React serve o conteúdo num <div hidden id="S:n"> e o move para o lugar: até ele
  // sumir, os localizadores veriam o conteúdo duas vezes.
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"]'));
};

const pelaApi = (page: Page, caminho: string, data?: unknown) =>
  page.context().request.post(`${URL_API}${caminho}`, { headers: { origin: URL_WEB }, data });

const lerDaApi = async <T>(page: Page, caminho: string) =>
  (await (await page.context().request.get(`${URL_API}${caminho}`)).json()) as T;

type SimulacaoDaApi = {
  id: string;
  numero: number;
  resultado: { totais: { devido: string; cbs: string; ibs: string } };
};

// "1250.50" -> "R$ 1.250,50", como a tela mostra.
const moeda = (t: string) => {
  const [i = "0", f = ""] = t.split(".");
  return `R$ ${i.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${f.padEnd(2, "0")}`;
};

const cadastrar = async (page: Page, cnpj = CNPJS_DA_FONTE.ativo) => {
  const r = await pelaApi(page, "/empresas-atendidas", {
    cnpj,
    razaoSocial: "Simulação Exemplo Ltda",
    nomeFantasia: "",
    cnae: "4691-5/00",
    municipio: "Ribeirão Preto",
    uf: "SP",
    regime: "Lucro Real",
  });
  return ((await r.json()) as { id: string }).id;
};

const criarItem = async (page: Page, empresaId: string, descricao: string) => {
  const caminho = `/empresas-atendidas/${empresaId}/itens`;
  const item = (await (
    await pelaApi(page, caminho, { descricao, tipo: "mercadoria", codigo: NCM, unidade: "UN" })
  ).json()) as { id: string };
  const corrigido = await pelaApi(page, `${caminho}/${item.id}/classificacao/corrigir`, {
    cClassTrib: CCLASSTRIB,
  });
  expect(corrigido.status()).toBe(200);
  return item.id;
};

const idDaVersao = (sequencia: number) =>
  sql(`select id from tabelas.versao where sequencia = ${sequencia}`);

const consumir = (contaId: string, usadas: number) =>
  sql(
    `insert into planos.consumo (conta_id, periodo, recurso, usadas)
     values ('${contaId}', date_trunc('month', now() at time zone 'America/Sao_Paulo')::date, 'simulacao', ${usadas})
     on conflict (conta_id, periodo, recurso) do update set usadas = ${usadas}`,
  );

const entrada = (itens: unknown[], extra: Record<string, unknown> = {}) => ({
  dataOperacao: "2026-11-19",
  uf: "SP",
  municipio: "Ribeirão Preto",
  itens,
  ...extra,
});

test("S2, S4: simula a partir de um Item sugerido, com aviso, rastreabilidade e memória de cálculo", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-simulacao-item@e2e.teste");
  const empresaId = await cadastrar(page);
  const itemId = await criarItem(page, empresaId, "Leite integral");
  const base = `/empresas/${empresaId}/simulacoes`;

  // Vazia: a lista diz o que pertence ali e leva à Nova Simulação.
  await abrir(page, base);
  await expect(
    page.getByRole("heading", { name: "Nenhuma Simulação salva nesta Empresa atendida" }),
  ).toBeVisible();

  // S2: o Item vem marcado (`?item=`), a Versão é dita antes de simular e o aviso aparece no formulário.
  await abrir(page, `${base}/nova?item=${itemId}`);
  await expect(page.getByText("Versão das tabelas que será usada")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Incluir Leite integral" })).toBeChecked();
  await expect(
    page.getByText("O resultado depende de 1 Item com Classificação apenas sugerida"),
  ).toBeVisible();
  await semViolacoes(page);
  await page.getByLabel("Valor de Leite integral").fill("1000,00");
  await page.getByLabel("Quantidade de Leite integral").fill("2");
  await page.getByRole("button", { name: /^Simular/ }).click();
  await page.waitForURL(new RegExp(`${base}/(?!nova)[^/?]+$`));
  await page.locator("main").first().waitFor();
  const id = page.url().split("/").pop() as string;
  const salva = await lerDaApi<SimulacaoDaApi>(
    page,
    `/empresas-atendidas/${empresaId}/simulacoes/${id}`,
  );

  // S4: resultado com a rastreabilidade na primeira dobra, o estado da Classificação e o aviso de dependência.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0001");
  const bloco = page.getByRole("group", { name: "Rastreabilidade do resultado" });
  await expect(bloco).toContainText("Versão 01");
  await expect(bloco).toContainText("1 sugerida");
  await expect(
    page.getByText("O resultado depende de 1 Item com Classificação apenas sugerida"),
  ).toBeVisible();
  const linha = page.getByRole("row", { name: /Leite integral/ });
  await expect(linha).toContainText("Sugerida");
  await expect(linha).toContainText(CCLASSTRIB);
  await expect(linha).toContainText(/LC 214\/2025|Art\./);
  await expect(page.getByText(moeda(salva.resultado.totais.devido)).first()).toBeVisible();
  await expect(page.getByText("Total devido")).toBeVisible();
  await semViolacoes(page);

  // A memória de cálculo mostra, por tributo, base, alíquota, valor e a fórmula do tratamento.
  await page.getByRole("link", { name: "Memória de cálculo", exact: true }).click();
  await expect(page).toHaveURL(/visao=memoria/);
  const memoria = page.getByRole("region", { name: "Memória de cálculo" });
  await expect(memoria.getByRole("row", { name: /CBS, tributo devido/ })).toBeVisible();
  await expect(memoria.getByRole("row", { name: /IBS estadual, tributo devido/ })).toBeVisible();
  await expect(
    memoria.getByRole("row", { name: /IBS municipal, tributo calculado/ }),
  ).toBeVisible();
  await expect(memoria.locator("code").first()).toBeVisible();
  await expect(memoria.getByRole("group", { name: "Rastreabilidade do resultado" })).toBeVisible();
  await semViolacoes(page);

  // A aba Transição (onda 2) ainda não tem dados reais com a API.
  await expect(
    page.getByRole("navigation", { name: "Visões da Simulação" }).getByRole("link"),
  ).toHaveText(["Resultado", "Memória de cálculo"]);

  // Exportar baixa o arquivo gerado pela API, na mesma sessão: o tipo confere com o conteúdo.
  const baixar = async (item: RegExp) => {
    await page.getByRole("button", { name: /^Exportar/ }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: item }).click(),
    ]);
    const caminho = await download.path();
    return { nome: download.suggestedFilename(), bytes: readFileSync(caminho) };
  };
  const pdf = await baixar(/^PDF/);
  expect(pdf.nome).toMatch(/\.pdf$/);
  expect(pdf.bytes.subarray(0, 5).toString()).toBe("%PDF-");
  const xlsx = await baixar(/^Planilha/);
  expect(xlsx.nome).toMatch(/\.xlsx$/);
  expect(xlsx.bytes.subarray(0, 2).toString()).toBe("PK"); // xlsx é um zip
  const csv = await baixar(/^CSV/);
  expect(csv.nome).toMatch(/\.csv$/);
  expect(csv.bytes.toString("utf8")).toContain("Leite integral");
  // Na mesma página nada mudou.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0001");

  // Confirmada a Classificação, a nova Simulação sai sem o aviso e a lista mostra as duas.
  await pelaApi(page, `/empresas-atendidas/${empresaId}/itens/${itemId}/classificacao/confirmar`);
  await abrir(page, `${base}/nova?item=${itemId}`);
  await expect(page.getByText("O resultado depende de")).toHaveCount(0);
  await page.getByLabel("Valor de Leite integral").fill("1000,00");
  await page.getByRole("button", { name: /^Simular/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0002");
  await expect(page.getByText("O resultado depende de")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
    "1 confirmada",
  );

  await abrir(page, base);
  await expect(page.getByText("2 Simulações salvas em")).toBeVisible();
  const mais_recente = page.getByRole("row", { name: /Simulação 0002/ });
  await expect(mais_recente).toContainText("SP");
  await expect(mais_recente).toContainText("Versão 01");
  await expect(page.getByRole("row", { name: /Simulação 0001/ })).toContainText(
    moeda(salva.resultado.totais.devido),
  );
  // A busca e o filtro vão à API.
  await page.getByRole("searchbox").fill("leite");
  await expect(page).toHaveURL(/q=leite/);
  await expect(page.getByRole("row")).toHaveCount(3);
  await page.getByRole("searchbox").fill("0002");
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByRole("searchbox").fill("inexistente");
  await expect(page.getByRole("heading", { name: "Nenhuma Simulação neste filtro" })).toBeVisible();
  await semViolacoes(page);
});

test("S3: simula avulsa sem gravar e salva numa Empresa atendida", async ({ browser }) => {
  const { page } = await entrarComo(browser, "contador-simulacao-avulsa@e2e.teste");
  const empresaId = await cadastrar(page);

  await abrir(page, "/simulacao");
  await expect(
    page.getByText(/consome uma Simulação do limite mensal e não é salva/),
  ).toBeVisible();
  await page.getByLabel("Descrição do Item").fill("Leite avulso");
  await page.getByLabel("NCM ou NBS").fill("0401.10.10");
  await page.getByLabel("cClassTrib").fill(CCLASSTRIB);
  await page.getByLabel("Valor de Leite avulso").fill("500,00");
  await page.getByLabel("Município de destino").fill("Campinas");
  await page.getByRole("button", { name: /^Simular/ }).click();

  await expect(page.getByRole("heading", { name: "Resultado da Simulação avulsa" })).toBeVisible();
  await expect(page.getByText("Esta Simulação não está salva")).toBeVisible();
  const resultadoDaAvulsa = page.getByRole("region", {
    name: "CBS, IBS e Imposto Seletivo por Item",
  });
  await expect(resultadoDaAvulsa.getByRole("row", { name: /Leite avulso/ })).toContainText(
    "Informada à mão",
  );
  const bloco = page.getByRole("group", { name: "Rastreabilidade do resultado" }).first();
  await expect(bloco).toContainText("Versão 01");
  await expect(bloco).toContainText("1 informada à mão");
  await expect(page.getByRole("row", { name: /CBS, tributo devido/ })).toBeVisible();
  await semViolacoes(page);
  // A avulsa não tem arquivo: o menu diz que é preciso salvar.
  await page.getByRole("button", { name: /^Exportar/ }).click();
  await expect(
    page.getByRole("menuitem", { name: "PDF, salve a Simulação para exportar" }),
  ).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  // A avulsa não grava: a Empresa atendida segue sem Simulação.
  const lista = await lerDaApi<{ totalSalvas: number }>(
    page,
    `/empresas-atendidas/${empresaId}/simulacoes`,
  );
  expect(lista.totalSalvas).toBe(0);

  // Salvar na Empresa atendida grava o resultado da avulsa (sem consumir de novo) e abre a Simulação gravada.
  await page.getByRole("button", { name: "Salvar na Empresa atendida" }).click();
  await page.waitForURL(new RegExp(`/empresas/${empresaId}/simulacoes/[^/]+$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0001");
  await expect(page.getByRole("row", { name: /Leite avulso/ })).toContainText("Informada à mão");
  await expect(page.getByText("Campinas, SP")).toBeVisible();
});

test("o motor recusa o Item certo e a tela aponta a linha, sem perder o que foi digitado", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-simulacao-recusa@e2e.teste");
  await abrir(page, "/simulacao");
  await page.getByLabel("Descrição do Item").fill("Leite bom");
  await page.getByLabel("NCM ou NBS").fill(NCM);
  await page.getByLabel("cClassTrib").fill(CCLASSTRIB);
  await page.getByLabel("Valor de Leite bom").fill("100,00");
  await page.getByLabel("Município de destino").fill("Campinas");
  await page.getByRole("button", { name: "Adicionar linha" }).click();
  await page.getByLabel("Descrição do Item").nth(1).fill("Código que não existe");
  await page.getByLabel("NCM ou NBS").nth(1).fill(NCM);
  await page.getByLabel("cClassTrib").nth(1).fill("999999");
  await page.getByLabel("Valor de Código que não existe").fill("100,00");
  await page.getByRole("button", { name: /^Simular/ }).click();

  await expect(page.getByText("Corrija os Itens indicados")).toBeVisible();
  const motivo = page.getByText("O cClassTrib 999999 não existe nas tabelas desta data.");
  await expect(motivo).toBeVisible();
  // O motivo está na linha do segundo Item e o campo aponta para ele.
  const linha = page.getByRole("row", { name: /Código que não existe/ });
  await expect(linha.getByLabel("Valor de Código que não existe")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Descrição do Item").first()).toHaveValue("Leite bom");
  await expect(page.getByLabel("Valor de Leite bom")).toHaveValue("100,00");
  await semViolacoes(page);
});

test("S5: refaz com a Versão vigente, compara e guarda as duas", async ({ browser }) => {
  const { page } = await entrarComo(browser, "contador-simulacao-refazer@e2e.teste");
  const empresaId = await cadastrar(page);
  const itemId = await criarItem(page, empresaId, "Leite integral");
  await pelaApi(page, `/empresas-atendidas/${empresaId}/itens/${itemId}/classificacao/confirmar`);
  const caminho = `/empresas-atendidas/${empresaId}/simulacoes`;
  const original = (await (
    await pelaApi(
      page,
      caminho,
      entrada([{ itemId, valor: "1000.00", quantidade: "3" }], { versaoTabelasId: idDaVersao(0) }),
    )
  ).json()) as SimulacaoDaApi;
  const antes = await lerDaApi<SimulacaoDaApi>(page, `${caminho}/${original.id}`);
  const base = `/empresas/${empresaId}/simulacoes`;

  // S1 marca a Versão antiga e oferece refazer.
  await abrir(page, base);
  const linha = page.getByRole("row", { name: /Simulação 0001/ });
  await expect(linha).toContainText("Versão 00");
  await expect(linha).toContainText("desatualizada");
  await expect(
    page.getByText(/1 Simulações usaram uma Versão das tabelas anterior à vigente/),
  ).toBeVisible();
  await page.getByRole("checkbox", { name: "Só as desatualizadas" }).click();
  await expect(page).toHaveURL(/desatualizadas=1/);
  await expect(page.getByRole("row")).toHaveCount(2);
  await linha.getByRole("link", { name: "Refazer e comparar" }).click();

  // S5 pede para refazer: a original não muda e o limite é dito antes.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Refazer a Simulação 0001");
  await expect(page.getByText(/usa uma Simulação do limite do mês/)).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("button", { name: "Refazer com a Versão 01" }).click();
  await page.waitForURL(/comparar\?refeita=/);
  const refeitaId = new URL(page.url()).searchParams.get("refeita") as string;
  const refeita = await lerDaApi<SimulacaoDaApi>(page, `${caminho}/${refeitaId}`);

  const comparacao = page.getByRole("region", {
    name: "Comparação entre a Simulação original e a refeita",
  });
  await expect(comparacao).toContainText("Versão 00");
  await expect(comparacao).toContainText("Versão 01");
  await expect(page.getByText("Devido na Versão 00")).toBeVisible();
  await expect(page.getByText(moeda(refeita.resultado.totais.devido)).first()).toBeVisible();
  await expect(page.getByText("Simulação refeita salva como a Simulação 0002")).toBeVisible();
  await semViolacoes(page);

  // A original é imutável; a refeita aponta para ela e a lista guarda as duas.
  expect(await lerDaApi<SimulacaoDaApi>(page, `${caminho}/${original.id}`)).toEqual(antes);
  expect((refeita as unknown as { simulacaoOriginalId: string }).simulacaoOriginalId).toBe(
    original.id,
  );
  await page.getByRole("link", { name: "Abrir a Simulação refeita" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0002");
  await expect(page.getByText("Esta Simulação refaz outra")).toBeVisible();
  await page.getByRole("link", { name: "Ver a comparação" }).click();
  await expect(page).toHaveURL(new RegExp(`/${original.id}/comparar\\?refeita=${refeitaId}`));
  await abrir(page, base);
  await expect(page.getByText("2 Simulações salvas em")).toBeVisible();

  // Uma comparação só vale para a Simulação que de fato refaz a original.
  await page.goto(`${base}/${refeitaId}/comparar?refeita=${original.id}`);
  await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
});

test("limite do Plano: simular fica bloqueado nas três telas, ler continua", async ({
  browser,
}) => {
  const { page, id: contaId } = await entrarComo(browser, "contador-simulacao-limite@e2e.teste");
  const empresaId = await cadastrar(page);
  const itemId = await criarItem(page, empresaId, "Leite integral");
  const original = (await (
    await pelaApi(
      page,
      `/empresas-atendidas/${empresaId}/simulacoes`,
      entrada([{ itemId, valor: "10.00" }]),
    )
  ).json()) as SimulacaoDaApi;
  const base = `/empresas/${empresaId}/simulacoes`;

  // Perto do limite: avisa, mas deixa simular.
  consumir(contaId, 17);
  await abrir(page, `${base}/nova?item=${itemId}`);
  await expect(page.getByText("Você usou 17 de 20 Simulações no Plano Gratuito")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Simular/ })).toBeEnabled();

  consumir(contaId, 20);
  await abrir(page, `${base}/nova?item=${itemId}`);
  await expect(
    page.getByText("Limite do Plano Gratuito atingido: 20 de 20 Simulações"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Simular/ })).toBeDisabled();
  await semViolacoes(page);

  await abrir(page, "/simulacao");
  await expect(
    page.getByText("Limite do Plano Gratuito atingido: 20 de 20 Simulações"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Simular/ })).toBeDisabled();

  await abrir(page, base);
  await expect(
    page.getByText("Limite do Plano Gratuito atingido: 20 de 20 Simulações"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Nova Simulação/ })).toBeDisabled();
  await semViolacoes(page);

  // Ler continua; refazer, que simula, não.
  await abrir(page, `${base}/${original.id}/comparar`);
  await expect(page.getByRole("button", { name: /^Refazer com a Versão/ })).toBeDisabled();
  await abrir(page, `${base}/${original.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulação 0001");

  // Se o limite estoura entre abrir a tela e simular, a API recusa e a tela diz o limite.
  consumir(contaId, 19);
  await abrir(page, `${base}/nova?item=${itemId}`);
  await page.getByLabel("Valor de Leite integral").fill("10,00");
  consumir(contaId, 20);
  await page.getByRole("button", { name: /^Simular/ }).click();
  await expect(
    page.getByText("Limite do Plano Gratuito atingido: 20 de 20 Simulações"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Simular/ })).toBeDisabled();
});

test("Simulação de outra Conta é 404 e a avulsa sem sessão vai ao login", async ({
  browser,
  page: anonima,
}) => {
  const dona = await entrarComo(browser, "contador-simulacao-dona@e2e.teste");
  const intrusa = await entrarComo(browser, "contador-simulacao-intrusa@e2e.teste");
  const empresaId = await cadastrar(dona.page);
  const itemId = await criarItem(dona.page, empresaId, "Item da dona");
  const s = (await (
    await pelaApi(
      dona.page,
      `/empresas-atendidas/${empresaId}/simulacoes`,
      entrada([{ itemId, valor: "10.00" }]),
    )
  ).json()) as SimulacaoDaApi;

  for (const rota of [
    `/empresas/${empresaId}/simulacoes`,
    `/empresas/${empresaId}/simulacoes/${s.id}`,
    `/empresas/${empresaId}/simulacoes/${s.id}/comparar`,
  ]) {
    await intrusa.page.goto(rota);
    await expect(intrusa.page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  }
  // O arquivo de outra Conta também é 404, não um download.
  const arquivo = await intrusa.page
    .context()
    .request.get(`${URL_WEB}/empresas/${empresaId}/simulacoes/${s.id}/exportar/pdf`);
  expect(arquivo.status()).toBe(404);
  await anonima.goto("/simulacao");
  await expect(anonima).toHaveURL(/\/entrar/);
});

for (const [tema, colorScheme] of [
  ["claro", "light"],
  ["escuro", "dark"],
] as const) {
  test.describe(`axe, ${tema}`, () => {
    test.use({ colorScheme });

    test("S1 a S5 e a avulsa com dados reais", async ({ browser }) => {
      const { page } = await entrarComo(browser, `contador-simulacao-axe-${tema}@e2e.teste`);
      const empresaId = await cadastrar(page);
      const itemId = await criarItem(page, empresaId, "Leite integral");
      const caminho = `/empresas-atendidas/${empresaId}/simulacoes`;
      const original = (await (
        await pelaApi(
          page,
          caminho,
          entrada([{ itemId, valor: "1000.00", quantidade: "2" }], {
            versaoTabelasId: idDaVersao(0),
          }),
        )
      ).json()) as SimulacaoDaApi;
      const refeita = (
        (await (await pelaApi(page, `${caminho}/${original.id}/refazer`)).json()) as {
          refeita: SimulacaoDaApi;
        }
      ).refeita;
      const base = `/empresas/${empresaId}/simulacoes`;
      for (const rota of [
        base,
        `${base}/nova?item=${itemId}`,
        `${base}/${original.id}`,
        `${base}/${original.id}?visao=memoria`,
        `${base}/${original.id}/comparar`,
        `${base}/${original.id}/comparar?refeita=${refeita.id}`,
        "/simulacao",
      ]) {
        await abrir(page, rota);
        await semViolacoes(page);
      }
      // O resultado da avulsa e a recusa por item, que só existem depois de simular.
      await page.getByLabel("NCM ou NBS").fill(NCM);
      await page.getByLabel("cClassTrib").fill(CCLASSTRIB);
      await page.getByLabel("Valor do Item").fill("50,00");
      await page.getByLabel("Município de destino").fill("Campinas");
      await page.getByRole("button", { name: /^Simular/ }).click();
      await expect(
        page.getByRole("heading", { name: "Resultado da Simulação avulsa" }),
      ).toBeVisible();
      await semViolacoes(page);
      await page.getByLabel("cClassTrib").fill("999999");
      await page.getByRole("button", { name: /^Simular/ }).click();
      await expect(page.getByText("Corrija os Itens indicados")).toBeVisible();
      await semViolacoes(page);
    });
  });
}
