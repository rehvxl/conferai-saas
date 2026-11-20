import { expect, type Page, test } from "@playwright/test";

const E = "/empresas/e_7k2m9q";
const A = `${E}/auditorias`;
const R = `${A}/aud_5k8n2`;

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // O React marca os nós que hidratou: antes disso nenhum atalho nem clique tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};

test.describe("Auditoria, navegação e atalhos", () => {
  test("g e depois a leva às Auditorias da Empresa ativa; n abre a Nova Auditoria", async ({
    page,
  }) => {
    await abrir(page, `${E}/itens`);
    await page.keyboard.press("g");
    await page.keyboard.press("a");
    await expect(page).toHaveURL(A);
    await page.keyboard.press("n");
    await expect(page).toHaveURL(`${A}/nova`);
  });

  test("a aba Auditorias leva a marca Pro no Gratuito e abre a explicação", async ({ page }) => {
    await abrir(page, `${A}?simular=gratuito`);
    await expect(page.getByRole("link", { name: /Auditorias Pro/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /recurso do Plano Pro/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Nova Auditoria/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Ver o Plano Pro" }).click();
    await expect(page).toHaveURL(/\/conta\/plano/);
  });

  test("no Pro a aba não leva a marca", async ({ page }) => {
    await abrir(page, A);
    await expect(page.getByRole("link", { name: "Auditorias", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Auditorias Pro/ })).toHaveCount(0);
  });
});

test.describe("U2, envio de arquivos", () => {
  test("sem arquivo, Iniciar fica desabilitado; um XML de exemplo leva ao relatório", async ({
    page,
  }) => {
    await abrir(page, `${A}/nova`);
    await expect(page.getByRole("button", { name: "Iniciar a Auditoria" })).toBeDisabled();
    await page.getByRole("button", { name: "Um XML" }).click();
    const iniciar = page.getByRole("button", { name: /Iniciar a Auditoria de 1 documento/ });
    await iniciar.click();
    await expect(page.getByText("Enviando os arquivos")).toBeVisible();
    await expect(page).toHaveURL(`${A}/aud_1a3b7`);
  });

  test("arquivos com problema ficam listados com o motivo e os demais seguem", async ({ page }) => {
    await abrir(page, `${A}/nova`);
    await page.getByRole("button", { name: "Arquivos com problema" }).click();
    await expect(page.getByText(/O ZIP passa de/)).toBeVisible();
    await expect(page.getByText("O ZIP não tem nenhum XML.", { exact: false })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Iniciar a Auditoria de 1 documento/ }),
    ).toBeEnabled();
    await page.getByRole("button", { name: "Remover notas-do-ano.zip" }).click();
    await expect(page.getByText(/O ZIP passa de/)).toHaveCount(0);
  });

  test("um ZIP leva à Auditoria em processamento", async ({ page }) => {
    await abrir(page, `${A}/nova`);
    await page.getByRole("button", { name: "Um ZIP", exact: true }).click();
    await page.getByRole("button", { name: /Iniciar a Auditoria de 60 documentos/ }).click();
    await expect(page).toHaveURL(`${A}/aud_7m3p1`);
  });

  test("arquivo que não é XML nem ZIP é recusado no campo", async ({ page }) => {
    await abrir(page, `${A}/nova`);
    await page.getByLabel(/XMLs de NF-e e NFS-e/).setInputFiles({
      name: "planilha.xlsx",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("x"),
    });
    await expect(page.getByText("Só XML ou ZIP: planilha.xlsx não foi adicionado.")).toBeVisible();
  });
});

test.describe("U3, relatório e painel do documento", () => {
  test("Enter na linha abre o painel; Esc fecha e devolve o foco à linha", async ({ page }) => {
    await abrir(page, R);
    const linha = page.getByRole("row", { name: /NF-e 000305/ });
    await linha.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/documento=aud_5k8n2_d05/);
    const painel = page.getByRole("region", { name: "Painel do documento" });
    await expect(painel).toBeFocused();
    await expect(painel.getByRole("heading", { name: /NF-e 000305/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/documento=/);
    await expect(linha).toBeFocused();
  });

  test("o painel mostra o esperado e o encontrado, a base legal e a Versão", async ({ page }) => {
    await abrir(page, `${R}?documento=aud_5k8n2_d03`);
    const painel = page.getByRole("region", { name: "Painel do documento" });
    await expect(painel.getByText("Versão das tabelas")).toBeVisible();
    await expect(painel.getByText("T-0042, 01/10/2026").first()).toBeVisible();
    await expect(painel.getByText("Esperado", { exact: true }).first()).toBeVisible();
    await expect(painel.getByRole("link", { name: /LC 214\/2025/ })).toBeVisible();
    await expect(
      painel.getByRole("link", { name: "Abrir o Item no catálogo" }).first(),
    ).toBeVisible();
  });

  test("com o painel aberto, j e k trocam de documento sem sair do painel", async ({ page }) => {
    await abrir(page, `${R}?documento=aud_5k8n2_d05`);
    const painel = page.getByRole("region", { name: "Painel do documento" });
    await expect(painel.getByRole("heading", { name: /NF-e 000305/ })).toBeVisible();
    await page.keyboard.press("j");
    await expect(page).toHaveURL(/documento=aud_5k8n2_d07/);
    await expect(painel.getByRole("heading", { name: /NFS-e 000307/ })).toBeVisible();
    await page.keyboard.press("k");
    await expect(page).toHaveURL(/documento=aud_5k8n2_d05/);
    await painel.getByRole("button", { name: /^Próximo/ }).click();
    await expect(page).toHaveURL(/documento=aud_5k8n2_d07/);
  });

  test("não conferidos vêm logo depois das divergências, antes dos sem divergência", async ({
    page,
  }) => {
    await abrir(page, R);
    const nomes = await page.getByRole("row").allInnerTexts();
    const ordem = (n: string) => nomes.findIndex((t) => t.includes(n));
    expect(ordem("NF-e 000309")).toBeGreaterThan(ordem("NF-e 000318"));
    expect(ordem("NF-e 000309")).toBeLessThan(ordem("NF-e 000301"));
    await expect(page.getByRole("row", { name: /NF-e 000309/ })).toContainText("Sem conferência");
  });

  test("filtro de gravidade vem na URL e Limpar filtros o desfaz", async ({ page }) => {
    await abrir(page, R);
    await page.getByRole("link", { name: /^Alta/ }).click();
    await expect(page).toHaveURL(/gravidade=alta/);
    await expect(page.getByRole("row", { name: /NF-e 000301/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Limpar filtros" }).click();
    await expect(page).not.toHaveURL(/gravidade/);
  });

  test("documento não conferido diz o motivo e não vira 'sem divergência'", async ({ page }) => {
    await abrir(page, `${R}?documento=aud_5k8n2_d09`);
    const painel = page.getByRole("region", { name: "Painel do documento" });
    await expect(painel.getByText("Documento não conferido")).toBeVisible();
    await expect(painel.getByText("Sem divergência", { exact: true })).toHaveCount(0);
  });

  test("Shift+E abre Exportar, e o PDF mostra o bloco de rastreabilidade em cada página", async ({
    page,
  }) => {
    await abrir(page, R);
    await page.keyboard.press("Shift+E");
    const menu = page.getByRole("menu", { name: "Exportar" });
    await expect(menu).toBeVisible();
    await page.getByRole("menuitem", { name: /PDF/ }).click();
    await expect(page).toHaveURL(`${R}/exportar?formato=pdf`);
    for (const n of [1, 2]) {
      const pagina = page.getByRole("article", { name: new RegExp(`Página ${n} de`) });
      await expect(pagina.getByText("Versões das tabelas")).toBeVisible();
    }
    await page.getByRole("button", { name: "Baixar o PDF" }).click();
    await expect(page.getByText(/PDF gerado: auditoria-0003/)).toBeVisible();
  });

  test("a planilha mostra as colunas da tela e a aba de rastreabilidade", async ({ page }) => {
    await abrir(page, `${R}/exportar?formato=planilha`);
    await expect(page.getByRole("columnheader", { name: "Base legal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Aba “Rastreabilidade”" })).toBeVisible();
  });

  test("Itens fora do catálogo: marcar e adicionar mostra o aviso e o estado", async ({ page }) => {
    await abrir(page, `${R}?visao=itens`);
    const botao = page.getByRole("button", { name: /Adicionar os selecionados ao catálogo/ });
    await expect(botao).toBeDisabled();
    await page.getByRole("checkbox", { name: /Selecionar Etiqueta autocolante/ }).click();
    await page.getByRole("button", { name: "Adicionar 1 Item ao catálogo" }).click();
    await expect(
      page.getByText(/1 Item adicionado ao catálogo de Empresa Exemplo 01 como sugerido/),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Adicionado como sugerido" })).toBeVisible();
  });

  test("do painel, adicionar o Item e gerar o DANFSe de uma NFS-e", async ({ page }) => {
    await abrir(page, `${R}?documento=aud_5k8n2_d09`);
    await page.getByRole("button", { name: "Adicionar o Item ao catálogo" }).click();
    await expect(page.getByText("Adicionado ao catálogo como sugerida").first()).toBeVisible();
    await abrir(page, `${R}?documento=aud_5k8n2_d07`);
    await page.getByRole("link", { name: "Gerar DANFSe" }).click();
    await expect(page).toHaveURL(`${R}/documentos/aud_5k8n2_d07/danfse`);
    await expect(page.getByRole("article", { name: "Prévia do DANFSe" })).toBeVisible();
    await page.getByRole("button", { name: "Baixar o PDF" }).click();
    await expect(page.getByText("PDF gerado: danfse-000307.pdf")).toBeVisible();
  });

  test("NF-e não tem DANFSe", async ({ page }) => {
    const r = await page.goto(`${R}/documentos/aud_5k8n2_d03/danfse`);
    expect(r?.status()).toBe(404);
  });

  test("Auditoria de outra Empresa atendida responde não encontrado", async ({ page }) => {
    const r = await page.goto("/empresas/e_3x8d4w/auditorias/aud_5k8n2");
    expect(r?.status()).toBe(404);
  });
});

test.describe("tarefa em segundo plano e erros", () => {
  test("em processamento: exportar desabilitado e, ao concluir, o aviso aparece", async ({
    page,
  }) => {
    await abrir(page, `${A}/aud_7m3p1?simular=concluindo`);
    await expect(page.getByText("Conferindo os documentos")).toBeVisible();
    await page.getByRole("button", { name: /Exportar/ }).click();
    await expect(
      page.getByRole("menuitem", { name: /Disponível quando a Auditoria concluir/ }),
    ).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(page.getByText(/Auditoria 0005 concluída: 60 documentos conferidos/)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Auditoria 0005 concluída", { exact: true })).toBeVisible();
  });

  test("concluída com erros: repetir só os que falharam", async ({ page }) => {
    await abrir(page, `${A}/aud_2h6w9`);
    await expect(page.getByText("2 documentos não foram processados")).toBeVisible();
    await page.getByRole("button", { name: "Repetir só os que falharam" }).click();
    await expect(page.getByText(/Os 2 documentos foram enviados de novo/)).toBeVisible();
  });

  test("o histórico filtra por período pelo seletor e pela evolução", async ({ page }) => {
    await abrir(page, A);
    await page.getByRole("link", { name: "outubro de 2026" }).click();
    await expect(page).toHaveURL(/periodo=2026-10/);
    await expect(page.getByRole("link", { name: /Auditoria 0003/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Auditoria 0004/ })).toHaveCount(0);
  });
});
