import { expect, type Page, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql, URL_API, URL_WEB } from "./e2e-apoio";
import { CNPJS_DA_FONTE } from "./e2e-preparar";

// Empresas atendidas (E1 a E4) contra a pilha real: Postgres de teste, API e web. A fonte pública de CNPJ
// é um servidor local com o formato da BrasilAPI (`e2e-preparar.ts`).
const formatar = (c: string) =>
  `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
const ATIVO = formatar(CNPJS_DA_FONTE.ativo);

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
};

const escolherRegime = async (page: Page, regime: string) => {
  await page.getByRole("combobox", { name: "Regime" }).click();
  await page.getByRole("option", { name: regime }).click();
};

// Cadastra pela API, com o cookie da sessão da página (mais rápido que a tela quando o teste é de outra coisa).
const cadastrarPelaApi = async (page: Page, cnpj: string) => {
  const r = await page.context().request.post(`${URL_API}/empresas-atendidas`, {
    headers: { origin: URL_WEB },
    data: {
      cnpj,
      razaoSocial: `Empresa ${cnpj.slice(-4)} Ltda`,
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

const virarPro = (contaId: string) =>
  sql(
    `insert into planos.evento_de_concessao (conta_id, acao, plano, motivo, por_conta_id)
     values ('${contaId}', 'concedida', 'pro', 'e2e', '${contaId}')`,
  );

test("E1, E2, E4: cadastra pelo CNPJ, lista, edita e arquiva; o limite do Gratuito segue valendo", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-e2@e2e.teste");

  // Primeiro uso: carteira vazia, com a ação seguinte à vista.
  await abrir(page, "/empresas");
  await expect(page.getByRole("heading", { name: "Nenhuma Empresa atendida ainda" })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar Empresa atendida" }).first().click();
  await expect(page).toHaveURL("/empresas/nova");

  // O CNPJ digitado preenche os dados públicos; o regime fora do Simples o contador escolhe.
  await hidratada(page);
  await page.getByLabel("CNPJ").fill(ATIVO);
  await expect(page.getByText("Dados preenchidos a partir dos dados públicos")).toBeVisible();
  await expect(page.getByLabel("Razão social")).toHaveValue("EXEMPLO COMERCIO DE EMBALAGENS LTDA");
  await expect(page.getByLabel("CNAE principal")).toHaveValue("4691-5/00");
  const cadastrar = page.getByRole("button", { name: "Cadastrar Empresa atendida" });
  await expect(cadastrar).toBeDisabled();
  await escolherRegime(page, "Lucro Presumido");
  await expect(cadastrar).toBeEnabled();
  await semViolacoes(page);
  await page.getByLabel("Razão social").fill("Embalagens Exemplo Ltda");
  await cadastrar.click();

  // A Empresa nasce com id opaco na URL, nunca o CNPJ.
  await expect(page).toHaveURL(/\/empresas\/[0-9a-f-]{36}$/);
  expect(page.url()).not.toContain(CNPJS_DA_FONTE.ativo);
  const empresaId = page.url().split("/").pop() as string;
  await expect(page.getByText("Embalagens Exemplo Ltda").first()).toBeVisible();
  await expect(page.getByText(ATIVO).first()).toBeVisible();

  // E1 lista e a busca acha por razão social e por parte do CNPJ.
  await abrir(page, "/empresas");
  const linha = page.getByRole("row", { name: /Embalagens Exemplo Ltda/ });
  await expect(linha).toContainText(ATIVO);
  await expect(linha).toContainText("Lucro Presumido");
  await abrir(page, "/empresas?q=embalagens");
  await expect(page.getByRole("row", { name: /Embalagens Exemplo/ })).toBeVisible();
  // Busca por CNPJ, completo ou parcial, nunca vai à URL (Q4): o resultado vem do estado da tela.
  await abrir(page, "/empresas");
  const busca = page.getByPlaceholder("Razão social ou CNPJ");
  const pedidos: string[] = [];
  page.on("request", (r) => pedidos.push(r.url()));
  for (const termo of [CNPJS_DA_FONTE.ativo.slice(0, 8), ATIVO]) {
    await busca.fill(termo);
    await expect(page.getByRole("row", { name: /Embalagens Exemplo/ })).toBeVisible();
    await page.waitForTimeout(600); // passa a pausa em que a busca por nome gravaria a URL
    expect(page.url()).toBe(`${URL_WEB}/empresas`);
  }
  await busca.fill("00000000000000");
  await expect(
    page.getByRole("heading", { name: /Nenhuma Empresa atendida com esses/ }),
  ).toBeVisible();
  // Nenhum pedido, da página ou da API, leva o CNPJ no endereço.
  expect(pedidos.filter((u) => u.includes(CNPJS_DA_FONTE.ativo.slice(0, 8)))).toEqual([]);
  // Termo de nome continua na URL, e voltar a um CNPJ a tira de lá.
  await busca.fill("embalagens");
  await expect(page).toHaveURL(/[?&]q=embalagens/);
  await busca.fill(CNPJS_DA_FONTE.ativo);
  await expect(page).not.toHaveURL(/q=/);
  await expect(page.getByRole("row", { name: /Embalagens Exemplo/ })).toBeVisible();
  await abrir(page, "/empresas?q=nada-parecido");
  await expect(
    page.getByRole("heading", { name: /Nenhuma Empresa atendida com esses/ }),
  ).toBeVisible();

  // E4: edita os dados e arquiva.
  await abrir(page, `/empresas/${empresaId}/dados`);
  await expect(page.getByLabel("CNPJ")).toHaveValue(ATIVO);
  await page.getByLabel("Município").fill("Campinas");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Dados salvos")).toBeVisible();
  await semViolacoes(page);
  await page.getByRole("button", { name: "Arquivar Empresa atendida" }).click();
  await expect(page.getByText("Empresa atendida arquivada, só leitura")).toBeVisible();
  await expect(page.getByLabel("Município")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Salvar" })).toBeDisabled();

  // Arquivada sai das ativas e aparece no filtro, e continua contando no limite do Gratuito (Q12).
  await abrir(page, "/empresas");
  await expect(page.getByRole("row", { name: /Embalagens Exemplo/ })).toHaveCount(0);
  await expect(page.getByText(/Limite do Plano Gratuito atingido: 1 de 1/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cadastrar Empresa atendida" }).first(),
  ).toBeDisabled();
  await abrir(page, "/empresas?situacao=arquivadas");
  const arquivada = page.getByRole("row", { name: /Embalagens Exemplo/ });
  await expect(arquivada).toContainText("arquivada");
  await semViolacoes(page);
  await abrir(page, "/empresas/nova");
  await expect(page.getByText(/Limite do Plano Gratuito atingido/)).toBeVisible();
  await page.getByLabel("CNPJ").fill(formatar(CNPJS_DA_FONTE.outroAtivo));
  await expect(page.getByText("Dados preenchidos a partir dos dados públicos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cadastrar Empresa atendida" })).toBeDisabled();

  // Desarquivar volta à lista de ativas.
  await abrir(page, `/empresas/${empresaId}/dados`);
  await page.getByRole("button", { name: "Desarquivar Empresa atendida" }).click();
  await expect(page.getByText("Empresa atendida desarquivada", { exact: true })).toBeVisible();
  await abrir(page, "/empresas");
  await expect(page.getByRole("row", { name: /Embalagens Exemplo/ })).toBeVisible();
});

test("E2: avisa CNPJ inválido, baixado e fonte indisponível, sem deixar cadastrar", async ({
  browser,
}) => {
  const { page } = await entrarComo(browser, "contador-e2-avisos@e2e.teste");
  await abrir(page, "/empresas/nova");
  const campo = page.getByLabel("CNPJ");
  const cadastrar = page.getByRole("button", { name: "Cadastrar Empresa atendida" });

  await campo.fill("11.222.333/0001-80");
  await expect(page.getByText("Os dígitos verificadores não conferem")).toBeVisible();
  await expect(cadastrar).toBeDisabled();

  await campo.fill(formatar(CNPJS_DA_FONTE.baixado));
  await expect(page.getByText("Este CNPJ está baixado na Receita")).toBeVisible();
  await expect(cadastrar).toBeDisabled();

  await campo.fill(formatar("11222333000343"));
  await expect(page.getByText("Não encontramos este CNPJ nos dados públicos")).toBeVisible();

  await campo.fill(formatar(CNPJS_DA_FONTE.indisponivel));
  await expect(page.getByText("Não foi possível consultar os dados públicos agora")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await expect(campo).toHaveValue(formatar(CNPJS_DA_FONTE.indisponivel));
  await semViolacoes(page);

  // Alfanumérico válido, e Simples Nacional já vem da fonte.
  await campo.fill("12.ABC.345/01DE-35");
  await expect(page.getByLabel("Razão social")).toHaveValue("EXEMPLO ALFANUMERICO LTDA");
  await expect(cadastrar).toBeEnabled();
});

test("Ctrl/⌘ K: troca rápida de Empresa atendida na mesma seção e cadastro por CNPJ, sem CNPJ na URL", async ({
  browser,
}) => {
  const { page, id } = await entrarComo(browser, "contador-paleta@e2e.teste");
  virarPro(id);
  const primeira = await cadastrarPelaApi(page, CNPJS_DA_FONTE.ativo);
  const segunda = await cadastrarPelaApi(page, CNPJS_DA_FONTE.outroAtivo);

  await abrir(page, `/empresas/${primeira}/dados`);
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type(CNPJS_DA_FONTE.outroAtivo.slice(0, 8));
  await page.getByRole("option", { name: /Empresa 0183 Ltda/ }).click();
  await expect(page).toHaveURL(`/empresas/${segunda}/dados`);
  expect(page.url()).not.toContain(CNPJS_DA_FONTE.outroAtivo);
  await expect(page.getByLabel("CNPJ")).toHaveValue(formatar(CNPJS_DA_FONTE.outroAtivo));

  // CNPJ válido de quem ainda não está na carteira: vai a E2 pelo estado da página.
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("12.ABC.345/01DE-35");
  await page.getByRole("option", { name: "Cadastrar Empresa atendida com este CNPJ" }).click();
  await expect(page).toHaveURL("/empresas/nova");
  await expect(page.getByLabel("CNPJ")).toHaveValue("12.ABC.345/01DE-35");
  await expect(page.getByLabel("Razão social")).toHaveValue("EXEMPLO ALFANUMERICO LTDA");
});

test("uma Conta não vê nem abre a Empresa atendida de outra", async ({ browser }) => {
  const dona = await entrarComo(browser, "contador-dona@e2e.teste");
  const intrusa = await entrarComo(browser, "contador-intrusa@e2e.teste");
  const empresaId = await cadastrarPelaApi(dona.page, CNPJS_DA_FONTE.ativo);

  await abrir(intrusa.page, "/empresas");
  await expect(
    intrusa.page.getByRole("heading", { name: "Nenhuma Empresa atendida ainda" }),
  ).toBeVisible();
  await intrusa.page.goto(`/empresas/${empresaId}`);
  await expect(intrusa.page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
});
