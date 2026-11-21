import { expect, test } from "@playwright/test";
import { entrarComo, hidratada, semViolacoes, sql } from "./e2e-apoio";

// N1 (central de avisos) contra a pilha real. A API não tem rota para criar aviso (quem cria é o job da nova
// Versão), então os avisos entram pelo banco de teste.
test("N1: vê os avisos não lidos, marca todos como lidos e o contador da barra acompanha, nos dois temas", async ({
  browser,
}) => {
  const { page, id: contaId } = await entrarComo(browser, "avisos@e2e.teste");
  const versaoId = sql("select id from tabelas.versao where vigente = true");
  sql(`insert into avisos.aviso (id, conta_id, tipo, titulo, corpo, versao_id, referencia) values
    ('av_e2e_versao', '${contaId}', 'nova_versao_afeta_itens', 'A Versão 01 afeta 2 Itens confirmados',
     'A Classificação continua confirmada até você agir.', '${versaoId}', '{"quantidadeItens":2,"quantidadeEmpresas":1}'),
    ('av_e2e_tarefa', '${contaId}', 'tarefa_concluida', 'A Auditoria concluiu', 'Relatório guardado.', null, '{}')`);

  await page.goto("/avisos", { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await hidratada(page);
  await expect(page.getByText("A Versão 01 afeta 2 Itens confirmados")).toBeVisible();
  await expect(page.getByText("A Auditoria concluiu")).toBeVisible();
  await expect(page.getByText("Não lido", { exact: true })).toHaveCount(2);
  // Sem `href` na API, o aviso de versão não tem link até a tela T6 ler da API.
  await expect(page.getByRole("link", { name: "Ver impacto" })).toHaveCount(0);

  // Contador da barra: dois não lidos.
  const avisosNaBarra = page.locator('a[href="/avisos"]').filter({ hasText: "Avisos" }).first();
  await expect(avisosNaBarra).toContainText("2");

  await semViolacoes(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await semViolacoes(page);
  await page.emulateMedia({ colorScheme: "light" });

  // Filtro por tipo: a aba de limite não tem aviso no backend, então fica vazia.
  await page.goto("/avisos?tipo=limite", { waitUntil: "load" });
  await hidratada(page);
  await expect(page.getByText("Nenhum aviso neste filtro")).toBeVisible();

  await page.goto("/avisos", { waitUntil: "load" });
  await hidratada(page);
  await page.getByRole("button", { name: "Marcar todos como lidos" }).click();
  await expect(page.getByText("Não lido", { exact: true })).toHaveCount(0);
  await expect(avisosNaBarra).not.toContainText("2");
  expect(
    sql(`select count(*) from avisos.aviso where conta_id = '${contaId}' and lido = false`),
  ).toBe("0");
});
