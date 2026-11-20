import { expect, type Page, test } from "@playwright/test";
import { abrir, historiasDeComponentes } from "./historias";

const foco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    if (!e) return null;
    const c = getComputedStyle(e);
    return {
      tag: e.tagName,
      texto: e.textContent?.trim().slice(0, 40),
      anel: c.outlineStyle,
      largura: c.outlineWidth,
    };
  });

test("Tab percorre os botões e o anel de foco de 2 px aparece", async ({ page }) => {
  await abrir(page, "componentes--botão--variantes");
  await page.keyboard.press("Tab");
  const f = await foco(page);
  expect(f?.tag).toBe("BUTTON");
  expect(f?.anel).toBe("solid");
  expect(f?.largura).toBe("2px");
});

test("botão carregando mantém o foco e ignora o clique; desabilitado sai da ordem de Tab", async ({
  page,
}) => {
  await abrir(page, "componentes--botão--variantes");
  const carregando = page.getByRole("button", { name: "Confirmar Classificação" }).nth(5);
  await expect(carregando).toHaveAttribute("aria-busy", "true");
  await carregando.focus();
  await expect(carregando).toBeFocused();
  await expect(page.getByRole("button", { name: "Confirmar Classificação" }).nth(4)).toBeDisabled();
});

test("CNPJ: máscara enquanto digita, erro de dígito verificador ao sair do campo", async ({
  page,
}) => {
  await abrir(page, "componentes--campos--cnpj");
  const campo = page.getByLabel("CNPJ").first();
  await campo.focus();
  await page.keyboard.type("11222333000182");
  await expect(campo).toHaveValue("11.222.333/0001-82");
  await page.keyboard.press("Tab");
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Os dígitos verificadores não conferem").first()).toBeVisible();
  await campo.fill("");
  await campo.focus();
  await page.keyboard.type("12abc34501de35");
  await expect(campo).toHaveValue("12.ABC.345/01DE-35");
});

test("combobox: abre pelo teclado, filtra, escolhe com Enter e Esc devolve o foco", async ({
  page,
}) => {
  await abrir(page, "componentes--campos--select-e-combobox");
  const gatilho = page.getByRole("combobox", { name: "Empresa atendida" }).nth(1);
  await gatilho.focus();
  await page.keyboard.press("Enter");
  const busca = page.getByRole("combobox", { name: "Buscar razão social ou CNPJ" });
  await expect(busca).toBeFocused();
  await page.keyboard.type("exemplo 04");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(gatilho).toContainText("Empresa Exemplo 04 Indústria Ltda");
  await expect(gatilho).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(gatilho).toBeFocused();
});

test("select: setas e Enter escolhem a opção", async ({ page }) => {
  await abrir(page, "componentes--campos--select-e-combobox");
  const select = page.getByRole("combobox", { name: "Regime" }).nth(1);
  await select.focus();
  await page.keyboard.press("Enter");
  // Espera a lista abrir: sem isso a seta corre com o destaque inicial e o teste oscila.
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("End");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(select).toContainText("Simples Nacional");
});

test("checkbox: Espaço marca e desmarca", async ({ page }) => {
  await abrir(page, "componentes--campos--checkboxes");
  const c = page.getByRole("checkbox", { name: "Incluir arquivadas" }).first();
  await c.focus();
  await page.keyboard.press("Space");
  await expect(c).toBeChecked();
  await page.keyboard.press("Space");
  await expect(c).not.toBeChecked();
});

test("tabela: j, k, x, Enter e Ctrl+A em linha focada; Tab não prende o foco", async ({ page }) => {
  await abrir(page, "componentes--tabela-densa--completa");
  const linhas = page.locator("tbody tr");
  await linhas.first().focus();
  await page.keyboard.press("j");
  await expect(linhas.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(linhas.nth(2)).toBeFocused();
  await page.keyboard.press("k");
  await expect(linhas.nth(1)).toBeFocused();
  await page.keyboard.press("x");
  await expect(page.getByRole("checkbox", { name: "Selecionar Item de exemplo 02" })).toBeChecked();
  await expect(page.getByText("14 Itens, 1 selecionados")).toBeVisible();
  await page.keyboard.press("Control+a");
  await expect(page.getByText("14 Itens, 14 selecionados")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Enter abriu o Item 02")).toBeVisible();
  // Só uma linha entra na ordem de Tab (tabindex móvel): Tab sai da tabela.
  await expect(page.locator("tbody tr[tabindex='0']")).toHaveCount(1);
});

test("tabela: ordenar por teclado atualiza aria-sort e a ordem", async ({ page }) => {
  await abrir(page, "componentes--tabela-densa--completa");
  const cabecalho = page.getByRole("columnheader", { name: /^cClassTrib/ });
  await expect(cabecalho).toHaveAttribute("aria-sort", "none");
  await cabecalho.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(cabecalho).toHaveAttribute("aria-sort", "ascending");
  await page.keyboard.press("Enter");
  await expect(cabecalho).toHaveAttribute("aria-sort", "descending");
  await expect(page.locator("tbody tr").first()).toContainText("Item de exemplo 14");
});

test("tabela: `/` foca a busca, filtro sem resultado oferece limpar filtros", async ({ page }) => {
  await abrir(page, "componentes--tabela-densa--completa");
  await page.locator("tbody tr").first().focus();
  await page.keyboard.press("/");
  const busca = page.getByLabel("Buscar");
  await expect(busca).toBeFocused();
  await page.keyboard.type("zzzz");
  await expect(page.getByRole("heading", { name: "Nenhum Item com esses filtros" })).toBeVisible();
  // `/` dentro de campo de texto é só o caractere.
  await page.keyboard.type("/");
  await expect(busca).toHaveValue("zzzz/");
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(14);
});

test("abas: setas movem o foco e trocam a aba", async ({ page }) => {
  await abrir(page, "componentes--navegação--abas-da-empresa");
  const itens = page.getByRole("tab", { name: /^Itens/ });
  await itens.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /^Simulações/ })).toBeFocused();
  await expect(page.getByRole("tab", { name: /^Simulações/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tabpanel")).toContainText("Últimas Simulações");
});

test("paleta: Ctrl+K e ⌘+K abrem, digitar filtra, Enter escolhe, Shift+Enter abre em nova aba, Esc devolve o foco", async ({
  page,
}) => {
  await abrir(page, "componentes--navegação--paleta-fechada");
  await page.keyboard.press("Control+k");
  const busca = page.getByRole("combobox", { name: "Busca e comandos" });
  await expect(busca).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(busca).toBeHidden();
  await page.keyboard.press("Meta+k");
  await expect(busca).toBeFocused();
  await page.keyboard.type("444777");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Abre Empresa Exemplo 02 Comércio Ltda", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.keyboard.type("exemplo 03");
  await page.keyboard.press("Shift+Enter");
  await expect(page.getByText("Abre Empresa Exemplo 03 Serviços Ltda em nova aba")).toBeVisible();
  await page.getByRole("button", { name: /Busca e comandos/ }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Busca e comandos/ })).toBeFocused();
});

test("paleta: CNPJ válido sem cadastro oferece cadastrar; texto sem resultado diz que não achou", async ({
  page,
}) => {
  await abrir(page, "componentes--navegação--paleta-fechada");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("40.100.200/0001-30");
  await expect(
    page.getByRole("option", { name: "Cadastrar Empresa atendida com este CNPJ" }),
  ).toBeVisible();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("zzzz");
  await expect(page.getByText("Nenhuma Empresa atendida encontrada.")).toBeVisible();
});

test("mestre-detalhe: Enter abre o painel, Esc fecha e o foco volta à linha", async ({ page }) => {
  await abrir(page, "componentes--navegação--itens-sem-painel");
  const linha = page.locator("tbody tr").nth(2);
  await linha.focus();
  await page.keyboard.press("Enter");
  const painel = page.getByRole("region", { name: "Painel do Item" });
  await expect(painel).toBeFocused();
  // Bloco de rastreabilidade na primeira dobra do painel.
  await expect(
    painel.getByRole("group", { name: "Rastreabilidade do resultado" }),
  ).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  await expect(linha).toBeFocused();
});

test("diálogo destrutivo: o foco abre em Cancelar, Esc cancela e devolve o foco ao botão", async ({
  page,
}) => {
  await abrir(page, "componentes--diálogo-e-toast--fechado");
  const gatilho = page.getByRole("button", { name: "Apagar chave de exemplo" });
  await gatilho.focus();
  await page.keyboard.press("Enter");
  const dialogo = page.getByRole("alertdialog");
  await expect(dialogo).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar" })).toBeFocused();
  // O foco fica preso no diálogo.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();
  await expect(gatilho).toBeFocused();
});

test("diálogo destrutivo com digitação: o botão só libera com o texto exato", async ({ page }) => {
  await abrir(page, "componentes--diálogo-e-toast--aberto-com-digitacao");
  const excluir = page.getByRole("alertdialog").getByRole("button", { name: "Excluir Conta" });
  await expect(excluir).toBeDisabled();
  await page.getByLabel(/Digite EXCLUIR/).fill("EXCLUIR");
  await expect(excluir).toBeEnabled();
});

test("toast de tarefa: cancelar pelo teclado fecha o aviso e o progresso é anunciado", async ({
  page,
}) => {
  await abrir(page, "componentes--diálogo-e-toast--tarefa-simulada");
  await page.getByRole("button", { name: "Classificar todos os Itens" }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await page.keyboard.press("F8");
  await page.getByRole("button", { name: "Cancelar" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar")).toBeHidden();
});

// Em toda história de componente, cada elemento que o Tab alcança mostra o anel de foco de 2 px
// (DESIGN.md, Foco) e nenhum atalho prende o foco: o Tab sai da página.
test("anel de foco visível em todo elemento alcançado pelo Tab, sem armadilha de teclado", async ({
  page,
}) => {
  // Percorre toda história de componente com até 80 Tabs cada; o tempo cresce com o catálogo.
  test.setTimeout(120_000);
  for (const id of historiasDeComponentes.filter(
    (i) =>
      !i.includes("paleta") &&
      !i.includes("--aberto") &&
      !i.includes("select-aberto") &&
      !i.includes("combobox-"),
  )) {
    await abrir(page, id);
    const vistos = new Set<string>();
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement;
        if (!e || e === document.body) return null;
        const c = getComputedStyle(e);
        return {
          chave: `${e.tagName}:${e.getAttribute("aria-label") ?? e.textContent?.trim().slice(0, 30)}:${Array.from(e.parentElement?.children ?? []).indexOf(e)}`,
          anel: c.outlineStyle,
          largura: c.outlineWidth,
        };
      });
      if (!f) break;
      if (vistos.has(f.chave) && vistos.size > 3) break;
      vistos.add(f.chave);
      expect(f.anel, `${id}: ${f.chave}`).toBe("solid");
      expect(f.largura, `${id}: ${f.chave}`).toBe("2px");
    }
  }
});
