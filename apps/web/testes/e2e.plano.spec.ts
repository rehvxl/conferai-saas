import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { EMAIL_DO_DONO, PORTA_DA_API, PORTA_DA_WEB } from "./e2e-preparar";

const URL_API = `http://localhost:${PORTA_DA_API}`;
const URL_WEB = `http://localhost:${PORTA_DA_WEB}`;

const SENHA = "senha-forte-123";

const sql = (comando: string) =>
  execFileSync(
    "docker",
    [
      "exec",
      process.env.E2E_POSTGRES as string,
      "psql",
      "-U",
      process.env.E2E_POSTGRES_USUARIO as string,
      "-d",
      process.env.E2E_POSTGRES_BANCO as string,
      "-tA",
      "-c",
      comando,
    ],
    { encoding: "utf8" },
  ).trim();

// Cadastra, confirma o e-mail no banco (o e-mail não é entregue aqui) e abre uma página já com a sessão,
// como a tela de login fará: o cookie da API vale para a web porque os dois estão em `localhost`.
const entrarComo = async (browser: Browser, email: string) => {
  const json = { "content-type": "application/json" };
  await fetch(`${URL_API}/contas/cadastro`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ nome: "Ana Contadora", email, senha: SENHA, aceiteTermos: true }),
  });
  sql(`update contas.conta set email_verified = true where email = '${email}'`);
  const resposta = await fetch(`${URL_API}/contas/entrar`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ email, senha: SENHA }),
  });
  const cookies = resposta.headers.getSetCookie().map((c) => {
    const [nome = "", ...valor] = (c.split(";")[0] ?? "").split("=");
    return { name: nome, value: valor.join("="), url: URL_WEB };
  });
  const context = await browser.newContext({ locale: "pt-BR", timezoneId: "America/Sao_Paulo" });
  await context.addCookies(cookies);
  const id = sql(`select id from contas.conta where email = '${email}'`);
  return { page: await context.newPage(), id };
};

const consumir = (contaId: string, recurso: "classificacao" | "simulacao", usadas: number) =>
  sql(
    `insert into planos.consumo (conta_id, periodo, recurso, usadas)
     values ('${contaId}', date_trunc('month', now() at time zone 'America/Sao_Paulo')::date, '${recurso}', ${usadas})
     on conflict (conta_id, periodo, recurso) do update set usadas = ${usadas}`,
  );

// O React marca os nós que hidratou: antes disso os cliques e a busca na URL não têm manipulador.
const hidratada = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );

const semViolacoes = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("C2: o contador vê o Plano Gratuito, o consumo do mês e o aviso perto do limite", async ({
  browser,
}) => {
  const { page, id } = await entrarComo(browser, "contador-c2@e2e.teste");

  await page.goto("/conta/plano");
  await expect(page.getByRole("heading", { name: "Plano e uso", level: 1 })).toBeVisible();
  await expect(page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  const uso = page.getByRole("region", { name: "Uso do mês" });
  await expect(uso.getByText("0 de 1", { exact: true })).toBeVisible();
  await expect(uso.getByText("0 de 20", { exact: true })).toHaveCount(2);
  await expect(page.getByRole("button", { name: /Assinar o Pro/ })).toBeDisabled();
  await expect(page.getByText("Perto do limite")).toHaveCount(0);
  await semViolacoes(page);

  consumir(id, "classificacao", 16);
  await page.reload();
  await expect(uso.getByText("16 de 20", { exact: true })).toBeVisible();
  await expect(uso.getByText("Perto do limite")).toBeVisible();
  await expect(page.getByText("Você está perto de um limite do Plano")).toBeVisible();

  consumir(id, "classificacao", 20);
  await page.reload();
  await expect(uso.getByText("Limite atingido")).toBeVisible();
  await expect(page.getByText("Você atingiu um limite do Plano")).toBeVisible();
  await semViolacoes(page);
});

test("AD1: o dono concede e revoga a Conta de teste, e o contador vê o efeito em C2", async ({
  browser,
}) => {
  const email = "contador-ad1@e2e.teste";
  const contador = await entrarComo(browser, email);
  const dono = await entrarComo(browser, EMAIL_DO_DONO);

  // Quem não é o dono não encontra a rota.
  await contador.page.goto("/admin/contas");
  await expect(contador.page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();

  const admin = dono.page;
  await admin.goto(`/admin/contas?q=${encodeURIComponent(email)}`);
  await hidratada(admin);
  await admin.getByRole("link", { name: email }).click();
  const detalhe = admin.getByRole("region", { name: "Detalhe da Conta" });
  await expect(detalhe.getByText("Gratuito", { exact: true })).toBeVisible();

  // Motivo é obrigatório.
  await detalhe.getByRole("button", { name: "Conceder Plano" }).click();
  await expect(detalhe.getByText("Diga o motivo da concessão")).toBeVisible();

  await detalhe.getByLabel("Motivo", { exact: true }).fill("Teste com contador convidado");
  await detalhe.getByRole("button", { name: "Conceder Plano" }).click();
  await expect(admin.getByText("Plano Pro concedido como Conta de teste")).toBeVisible();
  await expect(detalhe.getByText("Conta de teste", { exact: true })).toBeVisible();

  await contador.page.goto("/conta/plano");
  await expect(
    contador.page.getByText("Conta de teste, Plano concedido manualmente"),
  ).toBeVisible();
  await expect(contador.page.getByText("Teste com contador convidado")).toBeVisible();
  await expect(
    contador.page.getByRole("region", { name: "Uso do mês" }).getByText("0 de 1.000"),
  ).toBeVisible();

  await detalhe.getByRole("button", { name: "Revogar Conta de teste" }).click();
  await detalhe.getByLabel("Motivo da revogação").fill("Fim do período de testes");
  await detalhe.getByRole("button", { name: "Confirmar revogação" }).click();
  await expect(admin.getByText("Conta de teste revogada")).toBeVisible();

  const historico = admin.getByRole("region", { name: "Histórico de concessões e revogações" });
  await expect(historico.getByText("Fim do período de testes")).toBeVisible();
  await expect(historico.getByText("Teste com contador convidado")).toBeVisible();
  await expect(historico.getByText(EMAIL_DO_DONO).first()).toBeVisible();

  await contador.page.reload();
  await expect(contador.page.getByText("Plano Gratuito, sem cartão")).toBeVisible();
  await semViolacoes(admin);
});
