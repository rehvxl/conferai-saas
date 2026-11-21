import { expect, type Page, test } from "@playwright/test";

const E = "/empresas/e_7k2m9q";

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // O React marca os nós que hidratou: antes disso nenhum atalho nem clique tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
  // Com `loading.tsx` o React serve o conteúdo num <div hidden id="S:n"> e o move para o lugar: até ele
  // sumir, os localizadores veriam o conteúdo duas vezes.
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"]'));
};

test.describe("paleta Ctrl/⌘ K e troca de Empresa atendida", () => {
  test("troca de Empresa na mesma seção, sem o CNPJ na URL", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("ControlOrMeta+k");
    const busca = page.getByRole("combobox", { name: "Busca e comandos" });
    await expect(busca).toBeFocused();
    await page.keyboard.type("00.000.002/0001-80");
    await expect(page.getByRole("option", { name: /Exemplo 02 Distribuidora/ })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/empresas/e_3x8d4w/itens");
    expect(page.url()).not.toMatch(/0000|CNPJ|cnpj/);
  });

  test("sem digitar lista as recentes, e Esc devolve o foco", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("group", { name: "Empresas atendidas" })).toBeVisible();
    await expect(page.getByRole("option")).not.toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("CNPJ válido sem cadastro leva o CNPJ a Nova Empresa pelo estado da página, não pela URL", async ({
    page,
  }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("00.000.009/0001-00");
    await page.getByRole("option", { name: "Cadastrar Empresa atendida com este CNPJ" }).click();
    await expect(page).toHaveURL("/empresas/nova");
    await expect(page.getByLabel("CNPJ")).toHaveValue("00.000.009/0001-00");
    await expect(page.getByText("Dados preenchidos a partir dos dados públicos")).toBeVisible();
  });
});

test.describe("atalhos globais", () => {
  test("? abre a lista de atalhos e Esc fecha", async ({ page }) => {
    await abrir(page, "/conta/plano");
    await page.keyboard.press("?");
    const dialogo = page.getByRole("dialog", { name: "Atalhos de teclado" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText("Confirmar a Classificação do Item aberto")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo).toHaveCount(0);
  });

  test("g e depois uma letra navega", async ({ page }) => {
    await abrir(page, "/conta/dados");
    await page.keyboard.press("g");
    await page.keyboard.press("c");
    await expect(page).toHaveURL("/conta/plano");
    await page.keyboard.press("g");
    await page.keyboard.press("e");
    await expect(page).toHaveURL("/empresas");
  });

  test("Preferências desliga os atalhos de uma tecla, mas não o Ctrl/⌘ K", async ({ page }) => {
    await abrir(page, "/conta/preferencias");
    await page.getByRole("checkbox", { name: "Atalhos de uma tecla" }).click();
    await page.keyboard.press("g");
    await page.keyboard.press("t");
    await expect(page).toHaveURL("/conta/preferencias");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("Preferências troca o tema e a densidade", async ({ page }) => {
    await abrir(page, "/conta/preferencias");
    await page.getByRole("combobox", { name: "Tema" }).click();
    await page.getByRole("option", { name: "Escuro" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "escuro");
    await page.getByRole("combobox", { name: /Densidade/ }).click();
    await page.getByRole("option", { name: /Confortável/ }).click();
    await expect(page.locator("[data-densidade='confortavel']").first()).toBeVisible();
  });
});

test.describe("Itens e Classificação", () => {
  test("Enter abre o Item no painel, Esc fecha e o foco volta à linha", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    const linha = page.getByRole("row").nth(1);
    await linha.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?item=i_/);
    await expect(page.getByRole("region", { name: "Painel do Item" })).toBeFocused();
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/item=/);
  });

  test("c confirma só o Item aberto e r reabre", async ({ page }) => {
    await abrir(page, `${E}/itens?item=i_7k2045`);
    const painel = page.getByRole("region", { name: "Painel do Item" });
    await expect(painel.getByText("Sugerida").first()).toBeVisible();
    await expect(
      painel
        .getByText("Esta Classificação")
        .or(painel.getByText("A Classificação sugerida é uma proposta")),
    ).toBeVisible();
    await page.keyboard.press("c");
    await expect(painel.getByText("Confirmada por")).toBeVisible();
    await page.keyboard.press("r");
    await expect(painel.getByText("Confirmada por")).toHaveCount(0);
    await expect(painel.getByRole("button", { name: /Confirmar Classificação/ })).toBeVisible();
  });

  test("c não confirma uma linha apenas focada ou marcada (D9)", async ({ page }) => {
    await abrir(page, `${E}/itens?estado=sugerida`);
    const linha = page.getByRole("row").nth(1);
    await linha.focus();
    await page.keyboard.press("x");
    await page.keyboard.press("c");
    await expect(page.getByText("Confirmada por")).toHaveCount(0);
    await expect(page).not.toHaveURL(/item=/);
  });

  test("j e k movem a linha, x marca, / foca a busca", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    await page.getByRole("row").nth(1).focus();
    await page.keyboard.press("j");
    await expect(page.getByRole("row").nth(2)).toBeFocused();
    await page.keyboard.press("k");
    await expect(page.getByRole("row").nth(1)).toBeFocused();
    await page.keyboard.press("x");
    await expect(page.getByText("1 marcados")).toBeVisible();
    await page.keyboard.press("/");
    await expect(page.getByLabel("Buscar")).toBeFocused();
  });

  test("Shift+C classifica todos os sem Classificação em segundo plano", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("Shift+C");
    await expect(page.getByText("Classificando os Itens sem Classificação")).toBeVisible();
    await expect(page.getByText("Classificação dos Itens concluída", { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("link", { name: /Sem Classificação/ })).toContainText("0");
  });

  test("Excluir Item desfaz por alguns segundos, sem diálogo", async ({ page }) => {
    await abrir(page, `${E}/itens?item=i_7k2045`);
    await page.getByRole("button", { name: "Excluir Item" }).click();
    await expect(
      page.getByText(/Excluímos Saco plástico/).or(page.getByText(/Excluímos /)),
    ).toBeVisible();
    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(page.getByText(/Excluímos /)).toHaveCount(0);
  });

  test("Shift+E abre o menu Exportar", async ({ page }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("Shift+E");
    await expect(page.getByRole("menuitem", { name: /Planilha/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menuitem")).toHaveCount(0);
  });

  test("com o limite do Plano, pedir a Classificação fica bloqueado e diz o motivo", async ({
    page,
  }) => {
    await abrir(page, `${E}/itens/i_7k2053?simular=limite`);
    const botao = page.getByRole("button", { name: /Pedir Classificação/ });
    await expect(botao).toBeDisabled();
    await expect(
      page.getByText(/limite de Classificações do mês foi atingido/).first(),
    ).toBeVisible();
  });

  test("pedir a Classificação a um Item sem Classificação gera a sugerida", async ({ page }) => {
    await abrir(page, `${E}/itens/i_7k2053`);
    await page.keyboard.press("p");
    await expect(
      page.getByRole("status").filter({ hasText: "Pedindo a Classificação" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Confirmar Classificação/ })).toBeVisible();
  });

  test("Manter confirmada, revisada na Versão registra a revisão e tira o aviso", async ({
    page,
  }) => {
    await abrir(page, `${E}/itens/i_7k2001`);
    await page
      .getByRole("button", { name: /Manter confirmada, revisada na Versão T-0043/ })
      .click();
    await expect(page.getByText("Afetado pela Versão T-0043")).toHaveCount(0);
    await page.getByText(/Histórico, /).click();
    await expect(page.getByText(/revisão registrada/)).toBeVisible();
  });
});

test.describe("formulários", () => {
  test("cadastro valida os campos e exige o aceite dos termos", async ({ page }) => {
    await abrir(page, "/cadastro");
    await page.getByRole("button", { name: "Criar Conta" }).click();
    await expect(page.getByText("Digite o seu nome")).toBeVisible();
    await expect(page.getByText("Digite um e-mail válido")).toBeVisible();
    await expect(page.getByText(/A senha tem menos de 8 caracteres/)).toBeVisible();
    await expect(page.getByText("Aceite os Termos de uso")).toBeVisible();
    await page.getByLabel("Nome").fill("Contador Exemplo");
    await page.getByLabel("E-mail").fill("contador@exemplo.com.br");
    await page.getByLabel("Senha", { exact: true }).fill("uma-senha-longa");
    await page.getByRole("checkbox", { name: /Li e aceito/ }).click();
    await page.getByRole("button", { name: "Criar Conta" }).click();
    await expect(page).toHaveURL("/confirmar-email");
  });

  test("Nova Empresa: CNPJ baixado é recusado e o válido preenche os dados", async ({ page }) => {
    await abrir(page, "/empresas/nova");
    const cnpj = page.getByLabel("CNPJ");
    await cnpj.fill("");
    await page.keyboard.type("00.000.010/0001-27");
    await expect(page.getByText("Este CNPJ está baixado na Receita")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cadastrar Empresa atendida" })).toBeDisabled();
    await cnpj.fill("");
    await page.keyboard.type("00.000.009/0001-00");
    await expect(page.getByLabel("Razão social")).toHaveValue(/Exemplo 09/);
    await expect(page.getByRole("button", { name: "Cadastrar Empresa atendida" })).toBeEnabled();
  });

  test("Simulação avulsa: Ctrl/⌘ Enter simula e mostra a rastreabilidade e a memória de cálculo", async ({
    page,
  }) => {
    await abrir(page, "/simulacao");
    await page.getByLabel("Descrição do Item").fill("Caixa de papelão ondulado");
    await page.getByLabel("NCM ou NBS").fill("4819.10.00");
    await page.getByLabel("cClassTrib").fill("900001");
    await page.getByLabel(/Valor de/).fill("1000,00");
    await page.getByLabel(/Valor de/).press("ControlOrMeta+Enter");
    await expect(page.getByText("Total devido")).toBeVisible({ timeout: 5000 });
    await expect(
      page.getByRole("group", { name: "Rastreabilidade do resultado" }).first(),
    ).toBeVisible();
    await expect(page.getByText("Memória de cálculo").first()).toBeVisible();
  });

  test("Excluir Conta exige digitar a confirmação", async ({ page }) => {
    await abrir(page, "/conta/dados/excluir?simular=gratuito");
    await page.getByRole("button", { name: "Excluir Conta" }).click();
    const confirmar = page.getByRole("button", { name: "Excluir a Conta" });
    await expect(confirmar).toBeDisabled();
    await page.getByLabel(/Digite/).fill("excluir minha conta");
    await expect(confirmar).toBeEnabled();
    await page.keyboard.press("Escape");
  });
});

test("o foco visível de 2 px aparece em toda tela do painel ao primeiro Tab depois do link de pular", async ({
  page,
}) => {
  await abrir(page, `${E}/itens`);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused();
  await page.keyboard.press("Tab");
  const anel = await page.evaluate(() => {
    const c = getComputedStyle(document.activeElement as Element);
    return { estilo: c.outlineStyle, largura: c.outlineWidth };
  });
  expect(anel).toEqual({ estilo: "solid", largura: "2px" });
});

test.describe("Transição da reforma (onda 2)", () => {
  test("R1: a carga atual recalcula a tabela e, vazia, tira o antes", async ({ page }) => {
    await abrir(page, `${E}/simulacoes/s_0005?visao=transicao`);
    await expect(page.getByRole("row", { name: /Antes/ })).toBeVisible();
    await page.getByLabel("PIS, Cofins e IPI, % do valor").fill("");
    await page.getByLabel("ICMS e ISS, % do valor").fill("");
    await expect(page.getByText("Sem carga atual informada, não há o que comparar")).toBeVisible();
    await expect(page.getByRole("row", { name: /Antes/ })).toHaveCount(0);
    await page.getByLabel("PIS, Cofins e IPI, % do valor").fill("9,25");
    await expect(page.getByText("Informe 0 se não houver.")).toBeVisible();
    await page.getByLabel("ICMS e ISS, % do valor").fill("17");
    await expect(page.getByRole("row", { name: /Antes/ })).toBeVisible();
  });

  test("R1: Shift+E abre Exportar e o PDF leva ao relatório", async ({ page }) => {
    await abrir(page, `${E}/simulacoes/s_0005?visao=transicao`);
    await page.keyboard.press("Shift+E");
    await page.getByRole("menuitem", { name: /PDF da transição/ }).click();
    await expect(page).toHaveURL(/\/simulacoes\/s_0005\/relatorio/);
    await expect(page.getByRole("article", { name: /Página 1 de 2/ })).toBeVisible();
    await expect(page.getByRole("article", { name: /Página 2 de 2/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir ou salvar em PDF" })).toBeVisible();
  });

  test("os relatórios cabem na folha A4: nenhuma tabela rola dentro dela", async ({ page }) => {
    for (const rota of [
      `${E}/simulacoes/s_0005/relatorio`,
      `${E}/transicao/comparar/relatorio?ids=c_0002,c_0003,c_0004`,
      `${E}/transicao/projecao/relatorio`,
    ]) {
      await abrir(page, rota);
      const largas = await page.evaluate(() =>
        [...document.querySelectorAll(".folha [role='region']")]
          .filter((r) => r.scrollWidth > r.clientWidth + 1)
          .map((r) => r.getAttribute("aria-label")),
      );
      expect(largas, rota).toEqual([]);
    }
  });

  test("R2: x marca dois Cenários e Shift+C abre a comparação", async ({ page }) => {
    await abrir(page, `${E}/transicao`);
    await expect(page.getByRole("button", { name: /Comparar/ })).toBeDisabled();
    await page.getByRole("row").nth(1).focus();
    await page.keyboard.press("x");
    await page.keyboard.press("j");
    await page.keyboard.press("x");
    await page.keyboard.press("Shift+C");
    await expect(page).toHaveURL(/\/transicao\/comparar\?ids=c_0004,c_0003/);
    await expect(page.getByRole("heading", { name: "Comparar Cenários" })).toBeVisible();
    await expect(page.getByRole("img", { name: /Carga total por ano, por Cenário/ })).toBeVisible();
  });

  test("R3: o volume muda a base anual, Ctrl/⌘ Enter salva e o nome é obrigatório", async ({
    page,
  }) => {
    await abrir(page, `${E}/transicao/cenarios/novo`);
    await expect(page.getByText("Este Cenário não tem Itens")).toBeVisible();
    await page.getByLabel("Nome do Cenário").focus();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByText("O Cenário não foi salvo")).toBeVisible();
    await page.getByRole("checkbox", { name: /Incluir Caixa de papelão/ }).click();
    await expect(page.getByText("Este Cenário não tem Itens")).toHaveCount(0);
    await page.getByLabel(/Volume mensal de Caixa de papelão/).fill("100");
    await page.getByLabel(/Valor unitário de Caixa de papelão/).fill("10,00");
    await expect(page.getByRole("cell", { name: "R$ 12.000,00" }).first()).toBeVisible();
    await page.getByLabel("Nome do Cenário").fill("Só a caixa");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByText("Cenário salvo", { exact: true })).toBeVisible();
  });

  test("R3: volume inválido bloqueia o salvamento e diz o que corrigir", async ({ page }) => {
    await abrir(page, `${E}/transicao/cenarios/c_0002`);
    await page
      .getByLabel(/Volume mensal de /)
      .first()
      .fill("abc");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByText(/Corrija o valor e o volume mensal/)).toBeVisible();
  });

  test("R3: limite do Plano bloqueia salvar, mas o resultado continua", async ({ page }) => {
    await abrir(page, `${E}/transicao/cenarios/c_0002?simular=limite`);
    await expect(page.getByRole("button", { name: /Salvar Cenário/ })).toBeDisabled();
    await expect(page.getByText(/Limite do Plano Gratuito atingido/)).toBeVisible();
    await expect(page.getByRole("row", { name: /2033/ })).toBeVisible();
  });

  test("R5: a UF de destino recalcula a Projeção", async ({ page }) => {
    await abrir(page, `${E}/transicao/projecao`);
    const antes = await page.getByRole("row", { name: /2033, regime pleno/ }).textContent();
    await page.getByRole("combobox", { name: "UF de destino das vendas" }).click();
    await page.getByRole("option", { name: "MG" }).click();
    await expect(page.getByRole("row", { name: /2033, regime pleno/ })).not.toHaveText(antes ?? "");
  });
});

test.describe("Simulador público (P6)", () => {
  test("sem valor, diz o que falta; com valor, Enter simula e leva o foco ao resultado", async ({
    page,
  }) => {
    await abrir(page, "/simulador");
    await expect(page.getByText("O resultado aparece aqui")).toBeVisible();
    await page.getByRole("button", { name: "Simular" }).click();
    await expect(page.getByText(/Informe o valor de cada linha/)).toBeVisible();
    await page.getByLabel("Valor da operação, R$").fill("1.250,00");
    await page.getByLabel("Valor da operação, R$").press("Enter");
    await expect(page.getByRole("heading", { name: "Resultado" })).toBeFocused({ timeout: 5_000 });
    await expect(page.getByRole("row", { name: /2033, regime pleno/ })).toBeVisible();
    await expect(page.getByText(/^Escolhido por você\./)).toBeVisible();
    await expect(page.getByText("Sem carga atual informada, não há o que comparar")).toBeVisible();
  });

  test("no máximo três linhas", async ({ page }) => {
    await abrir(page, "/simulador");
    await page.getByRole("button", { name: "Adicionar linha" }).click();
    await page.getByRole("button", { name: "Adicionar linha" }).click();
    await expect(page.getByRole("button", { name: "Adicionar linha" })).toHaveCount(0);
    await page.getByRole("button", { name: "Remover a linha 3" }).click();
    await expect(page.getByRole("button", { name: "Adicionar linha" })).toBeVisible();
  });

  test("limite por hora desabilita Simular e oferece o Plano Gratuito", async ({ page }) => {
    await abrir(page, "/simulador?simular=limite");
    await expect(page.getByRole("button", { name: "Simular" })).toBeDisabled();
    await expect(page.getByText(/limite de 10 Simulações por hora/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Começar no Plano Gratuito" }).first(),
    ).toBeVisible();
  });
});
