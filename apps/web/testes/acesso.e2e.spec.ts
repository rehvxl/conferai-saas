import { expect, type Page, test } from "@playwright/test";
import { COM_GOOGLE, SEM_GOOGLE } from "../playwright.acesso.config";

// Fluxos de acesso contra a pilha real: cadastro, confirmação pelo e-mail (Mailpit), entrar e sair.
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";
const SENHA = "uma-senha-longa-123";

const novoEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@exemplo.teste`;

type Resumo = { ID: string };

// Link do e-mail mais recente para `para` com `assunto` no Mailpit. O e-mail sai em segundo plano,
// então espera até chegar.
const linkDoEmail = async (para: string, assunto: string) => {
  let id = "";
  await expect
    .poll(
      async () => {
        const busca = new URLSearchParams({ query: `to:${para} subject:"${assunto}"` });
        const { messages } = (await (await fetch(`${MAILPIT}/api/v1/search?${busca}`)).json()) as {
          messages: Resumo[];
        };
        id = messages[0]?.ID ?? "";
        return id;
      },
      { message: `e-mail "${assunto}" para ${para} no Mailpit`, timeout: 15_000 },
    )
    .not.toBe("");
  const { Text } = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as {
    Text: string;
  };
  const link = /https?:\/\/\S+/.exec(Text)?.[0];
  if (!link) throw new Error("e-mail sem link");
  return link;
};

const abrir = async (page: Page, url: string) => {
  await page.goto(url);
  // Antes da hidratação o clique ainda não tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};

const cadastrar = async (page: Page, email: string) => {
  await abrir(page, "/cadastro");
  await page.getByLabel("Nome").fill("Ana Contadora");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA);
  await page.getByRole("checkbox", { name: /Li e aceito/ }).click();
  await page.getByRole("button", { name: "Criar Conta" }).click();
  await expect(page).toHaveURL("/confirmar-email");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
};

const confirmar = async (page: Page, email: string) => {
  await abrir(page, await linkDoEmail(email, "Confirme seu e-mail"));
  await expect(page.getByRole("heading", { name: "E-mail confirmado" })).toBeVisible();
};

const entrar = async (page: Page, email: string, senha = SENHA) => {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
};

const sair = async (page: Page) => {
  await page.getByRole("button", { name: "Conta", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
};

test("cadastro, confirmação pelo e-mail, entrar e sair", async ({ page }) => {
  const email = novoEmail();
  await cadastrar(page, email);

  // Sem confirmar o e-mail não entra, e a tela avisa.
  await abrir(page, "/entrar");
  await entrar(page, email);
  await expect(page.getByText("Confirme seu e-mail para entrar")).toBeVisible();

  // O link do e-mail confirma a Conta e já inicia a sessão.
  await confirmar(page, email);
  await page.getByRole("link", { name: "Abrir o painel" }).click();
  await expect(page).toHaveURL("/empresas");
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();

  await sair(page);
  // Sem sessão o painel leva a Entrar e guarda o destino.
  await page.goto("/empresas");
  await expect(page).toHaveURL("/entrar?proximo=%2Fempresas");

  await entrar(page, email, "senha-incorreta-123");
  await expect(
    page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos" }),
  ).toBeVisible();

  await entrar(page, email);
  await expect(page).toHaveURL("/empresas");
  await sair(page);
});

test("a Conta mostra as formas de entrar e sai de todos os dispositivos", async ({ page }) => {
  const email = novoEmail();
  await cadastrar(page, email);
  await confirmar(page, email);
  await page.getByRole("link", { name: "Abrir o painel" }).click();

  await abrir(page, "/conta");
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("Ligado a esta Conta")).toBeVisible();
  await page.getByRole("button", { name: "Sair em todos os dispositivos" }).click();
  await expect(page.getByText("Saímos da Conta em todos os dispositivos")).toBeVisible();

  await page.goto("/conta");
  await expect(page).toHaveURL(/\/entrar/);
});

test("recuperar e redefinir a senha pelo e-mail", async ({ page }) => {
  const email = novoEmail();
  await cadastrar(page, email);
  await confirmar(page, email);

  await abrir(page, "/recuperar-senha");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(
    page.getByText("Se houver uma Conta com este e-mail, enviamos o link"),
  ).toBeVisible();

  const novaSenha = "outra-senha-longa-456";
  await abrir(page, await linkDoEmail(email, "Redefinição de senha"));
  await page.getByLabel("Senha nova", { exact: true }).fill(novaSenha);
  await page.getByLabel("Repita a senha nova").fill(novaSenha);
  await page.getByRole("button", { name: "Salvar senha nova" }).click();
  await expect(page.getByRole("heading", { name: "Senha alterada" })).toBeVisible();

  // O link vale uma vez só.
  await abrir(page, await linkDoEmail(email, "Redefinição de senha"));
  await page.getByLabel("Senha nova", { exact: true }).fill(novaSenha);
  await page.getByLabel("Repita a senha nova").fill(novaSenha);
  await page.getByRole("button", { name: "Salvar senha nova" }).click();
  await expect(page.getByRole("heading", { name: "Este link não vale mais" })).toBeVisible();

  await abrir(page, "/entrar");
  await entrar(page, email, SENHA);
  await expect(
    page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos" }),
  ).toBeVisible();
  await entrar(page, email, novaSenha);
  await expect(page).toHaveURL("/empresas");
});

test.describe("login com Google", () => {
  test("com credenciais o botão leva ao Google, e o retorno com erro volta a Entrar", async ({
    page,
  }) => {
    // Nada sai para o Google de verdade: a navegação a ele é interceptada.
    await page.route("https://accounts.google.com/**", (rota) =>
      rota.fulfill({ contentType: "text/html", body: "<main>Google simulado</main>" }),
    );
    for (const rota of ["/cadastro", "/entrar"]) {
      await abrir(page, rota);
      await expect(page.getByRole("button", { name: /com o Google/ })).toBeVisible();
    }

    await page.getByRole("button", { name: "Entrar com o Google" }).click();
    await page.waitForURL(/accounts\.google\.com/);
    const google = new URL(page.url());
    expect(google.searchParams.get("client_id")).toBe("e2e-id.apps.googleusercontent.com");
    // O retorno do Google passa pela web (a origem que guarda o cookie do `state`).
    expect(google.searchParams.get("redirect_uri")).toBe(
      `http://localhost:${COM_GOOGLE.web}/contas/auth/callback/google`,
    );
    expect(google.searchParams.get("scope")).toContain("email");

    // O usuário nega o acesso no Google: o Better Auth devolve a Entrar com o código do erro.
    const state = google.searchParams.get("state");
    await page.goto(`/contas/auth/callback/google?error=access_denied&state=${state}`);
    await expect(page).toHaveURL("/entrar?error=access_denied");
    await expect(page.getByText("Você cancelou a entrada com o Google")).toBeVisible();
  });

  test.describe("sem credenciais", () => {
    test.use({ baseURL: `http://localhost:${SEM_GOOGLE.web}` });

    test("o botão não aparece e a tela continua funcionando", async ({ page }) => {
      for (const [rota, botao] of [
        ["/cadastro", "Criar Conta"],
        ["/entrar", "Entrar"],
      ] as const) {
        await abrir(page, rota);
        await expect(page.getByRole("button", { name: botao, exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /com o Google/ })).toHaveCount(0);
      }
    });
  });
});
