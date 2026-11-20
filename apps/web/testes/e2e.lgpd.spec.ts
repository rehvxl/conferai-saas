import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import {
  entrarComo,
  enviarEvento,
  hidratada,
  SENHA,
  semViolacoes,
  sql,
  URL_API,
} from "./e2e-apoio";
import { URL_DO_STRIPE } from "./stripe-falso";

const FRASE = "excluir minha conta";

const contasComEmail = (email: string) =>
  sql(`select count(*) from contas.conta where email = '${email}'`);

// Abre o diálogo de C4 e digita a frase; o botão de confirmar só libera com ela.
const prepararExclusao = async (page: Page) => {
  await page.goto("/conta/dados/excluir");
  await hidratada(page);
  await page.getByRole("button", { name: "Excluir Conta" }).click();
  const dialogo = page.getByRole("alertdialog");
  const confirmar = dialogo.getByRole("button", { name: "Excluir a Conta" });
  await expect(confirmar).toBeDisabled();
  await dialogo.getByLabel(/Digite/).fill(FRASE);
  await expect(confirmar).toBeEnabled();
  return { dialogo, confirmar };
};

test("C3: o contador pede a exportação, acompanha o job e baixa o ZIP", async ({ browser }) => {
  const { page } = await entrarComo(browser, "contador-exporta@e2e.teste");

  await page.goto("/conta/dados");
  await hidratada(page);
  await expect(page.getByRole("heading", { name: "Dados e privacidade", level: 1 })).toBeVisible();
  await expect(page.getByText(/Aceitos em/)).toBeVisible();
  await semViolacoes(page);

  await page.getByRole("button", { name: "Exportar meus dados" }).click();
  await expect(page.getByText("O arquivo está pronto")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/O link vale até/)).toBeVisible();
  await semViolacoes(page);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Baixar o arquivo (ZIP)" }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toMatch(/^conferai-exportacao-.+\.zip$/);
  const bytes = readFileSync(await arquivo.path());
  // Assinatura de um ZIP e os nomes das partes (ficam em claro no diretório do arquivo).
  expect(bytes.subarray(0, 4).toString("hex")).toBe("504b0304");
  expect(bytes.includes("LEIA-ME.txt")).toBe(true);
  expect(bytes.includes("contas.json")).toBe(true);
});

test("C4: excluir a Conta pede a frase e a senha, apaga tudo e encerra a sessão", async ({
  browser,
}) => {
  const email = "contador-exclui@e2e.teste";
  const { page } = await entrarComo(browser, email);

  await page.goto("/conta/dados/excluir");
  await expect(page.getByRole("heading", { name: "Excluir Conta", level: 1 })).toBeVisible();
  await expect(page.getByText("Você não tem Assinatura ativa")).toBeVisible();
  await semViolacoes(page);

  const { dialogo, confirmar } = await prepararExclusao(page);
  await semViolacoes(page);

  // Sem a senha, nada é apagado.
  await confirmar.click();
  await expect(dialogo.getByText("Informe a sua senha para confirmar.")).toBeVisible();
  expect(contasComEmail(email)).toBe("1");

  // Senha errada, idem.
  await dialogo.getByLabel("Sua senha").fill("senha-errada-123");
  await confirmar.click();
  await expect(dialogo.getByText("A senha não confere.")).toBeVisible();
  expect(contasComEmail(email)).toBe("1");

  await dialogo.getByLabel("Sua senha").fill(SENHA);
  await confirmar.click();
  await expect(page.getByText("Conta excluída", { exact: true })).toBeVisible();
  expect(contasComEmail(email)).toBe("0");

  // A sessão acabou: o painel leva ao login e a senha antiga não entra mais.
  await page.goto("/conta/dados");
  await expect(page).toHaveURL(/\/entrar/);
  const entrar = await fetch(`${URL_API}/contas/entrar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, senha: SENHA }),
  });
  expect(entrar.status).toBe(401);
});

test("C4: falha do Stripe ao cancelar a Assinatura não apaga nada, e a nova tentativa funciona", async ({
  browser,
}) => {
  const email = "contador-stripe-falha@e2e.teste";
  const { page, id } = await entrarComo(browser, email);
  const assinatura = `sub_${id}`;
  const emTrintaDias = Math.floor(Date.now() / 1000) + 30 * 86_400;

  await enviarEvento(id, "created", { fimDoPeriodo: emTrintaDias });
  await fetch(`${URL_DO_STRIPE}/controle/recusar-cancelamento/${assinatura}`, { method: "POST" });

  await page.goto("/conta/dados/excluir");
  await expect(page.getByText(/A Assinatura do Pro é cancelada no Stripe/).first()).toBeVisible();
  const { dialogo, confirmar } = await prepararExclusao(page);
  await dialogo.getByLabel("Sua senha").fill(SENHA);
  await confirmar.click();

  await expect(dialogo.getByText("Não foi possível cancelar a Assinatura no Stripe")).toBeVisible();
  expect(contasComEmail(email)).toBe("1");

  // O Stripe volta: a mesma tela conclui, e o cancelamento chegou a ele.
  await fetch(`${URL_DO_STRIPE}/controle/recusar-cancelamento/${assinatura}`, { method: "DELETE" });
  await confirmar.click();
  await expect(page.getByText("Conta excluída", { exact: true })).toBeVisible();
  expect(contasComEmail(email)).toBe("0");
  const registro = (await (await fetch(`${URL_DO_STRIPE}/registro`)).json()) as {
    caminho: string;
    campos: Record<string, string>;
  }[];
  expect(
    registro.filter((p) => p.caminho === `/v1/subscriptions/${assinatura}`).length,
  ).toBeGreaterThanOrEqual(2);
});

test("P3 e P4: Termos de uso e Política de privacidade são páginas reais, com versão, e passam no axe", async ({
  page,
}) => {
  for (const [rota, titulo] of [
    ["/termos", "Termos de uso"],
    ["/privacidade", "Política de privacidade"],
  ] as const) {
    await page.goto(rota);
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeVisible();
    await expect(page.getByText(/Versão 1, vigente desde/)).toBeVisible();
    await expect(page.getByText("deve ser revisado por advogado")).toBeVisible();
    await expect(page.getByText("[razão social]").first()).toBeVisible();
    await semViolacoes(page);
  }

  // A cláusula do profissional e os direitos do titular estão onde o contador os procura.
  await page.goto("/termos");
  await expect(page.getByRole("heading", { name: /A decisão é do profissional/ })).toBeVisible();
  await expect(page.getByText(/quem decide é o contador/)).toBeVisible();
  await page.goto("/privacidade");
  await expect(
    page.getByRole("heading", { name: /Seus direitos e como exercê-los/ }),
  ).toBeVisible();

  // O rodapé da landing leva às duas páginas.
  await page.goto("/");
  const rodape = page.getByRole("navigation", { name: "Rodapé" });
  await expect(rodape.getByRole("link", { name: "Termos de uso" })).toHaveAttribute(
    "href",
    "/termos",
  );
  await expect(rodape.getByRole("link", { name: "Privacidade" })).toHaveAttribute(
    "href",
    "/privacidade",
  );
});

test("o painel tem o rodapé com Termos e Privacidade", async ({ browser }) => {
  const { page } = await entrarComo(browser, "contador-rodape@e2e.teste");
  await page.goto("/conta");
  const rodape = page.getByRole("navigation", { name: "Rodapé" });
  await expect(rodape.getByRole("link", { name: "Termos de uso" })).toBeVisible();
  await expect(rodape.getByRole("link", { name: "Política de privacidade" })).toBeVisible();
});
