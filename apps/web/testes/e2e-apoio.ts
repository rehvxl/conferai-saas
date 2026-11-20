import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page } from "@playwright/test";
import { PORTA_DA_API, PORTA_DA_WEB } from "./e2e-portas";

// Apoio dos ponta a ponta que entram pela API com sessão (Plano e uso, Empresas atendidas).
export const URL_API = `http://localhost:${PORTA_DA_API}`;
export const URL_WEB = `http://localhost:${PORTA_DA_WEB}`;

const SENHA = "senha-forte-123";

export const sql = (comando: string) =>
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
// Cada Conta chega de um IP próprio (a API do e2e confia no `x-forwarded-for`): o limite de 5 cadastros por
// hora e por IP não deve valer entre testes que criam várias Contas.
export const entrarComo = async (browser: Browser, email: string) => {
  const ip = Array.from({ length: 3 }, () => Math.floor(Math.random() * 256)).join(".");
  const json = { "content-type": "application/json", "x-forwarded-for": `10.${ip}` };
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

// O React marca os nós que hidratou: antes disso os cliques e a busca na URL não têm manipulador.
export const hidratada = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );

export const semViolacoes = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};
