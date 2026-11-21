import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";
import { COM_GOOGLE, SEM_GOOGLE, SIMULADA } from "./testes/e2e-portas";

// Ponta a ponta do acesso (issues #20 e #21) e dos provedores simulados (issue #104) com a pilha de verdade:
// API (Hono + Better Auth) sobre Postgres, e-mail no Mailpit e a web pelo build de produção (`next build`). Precisa de Postgres e Mailpit no ar (`docker compose up -d`, ou os
// `services` do CI): `DATABASE_URL`, `SMTP_URL` e `MAILPIT_URL` mudam os endereços padrão do compose.
//
// Duas pilhas, uma por jeito de configurar o login com Google: a principal tem credenciais de mentira (o
// botão aparece e o teste confere o redirecionamento ao Google sem chamá-lo) e a outra não tem nenhuma (o
// botão some). A troca do código do Google, o vínculo e o aceite dos termos são do teste da API, com o
// Google simulado.
//
// A terceira pilha liga `PROVEDORES_SIMULADOS` (Google e Stripe locais, sem credenciais) para o e2e dos
// provedores simulados (`simulados.e2e.spec.ts`). As duas primeiras o desligam: o padrão em desenvolvimento
// é ligado, e elas conferem o comportamento com credenciais reais ou sem nenhuma.
// As portas vivem em `testes/e2e-portas.ts`, junto das do e2e da pilha real.
export { COM_GOOGLE, SEM_GOOGLE, SIMULADA };

const url = (porta: number) => `http://localhost:${porta}`;

type Servidores = Extract<NonNullable<PlaywrightTestConfig["webServer"]>, unknown[]>;

const pilha = (
  { web, api }: typeof COM_GOOGLE,
  modo: "com-google" | "sem-google" | "simulada",
): Servidores => [
  {
    // `main.ts` aplica as migrations na subida.
    command: "pnpm --dir ../api exec tsx src/main.ts",
    url: `${url(api)}/saude`,
    reuseExistingServer: false,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ?? "postgres://conferai:conferai@localhost:5432/conferai",
      BETTER_AUTH_SECRET: "e2e-segredo-de-teste-com-mais-de-32-caracteres",
      // A API é alcançada pela web (o `proxy.ts` repassa `/contas/*`): ambas têm a origem da web.
      API_URL: url(web),
      WEB_URL: url(web),
      SMTP_URL: process.env.SMTP_URL ?? "smtp://localhost:1025",
      PORT: String(api),
      LOG_LEVEL: "warn",
      GOOGLE_CLIENT_ID: modo === "com-google" ? "e2e-id.apps.googleusercontent.com" : "",
      GOOGLE_CLIENT_SECRET: modo === "com-google" ? "e2e-segredo" : "",
      PROVEDORES_SIMULADOS: String(modo === "simulada"),
    },
  },
  {
    command: `pnpm exec next start -p ${web}`,
    url: `${url(web)}/entrar`,
    reuseExistingServer: false,
    // A pilha simulada liga as telas integradas à API (Plano e uso) e o painel de desenvolvimento, que
    // falam com a API por `API_URL` com a origem `WEB_URL`.
    env: {
      API_INTERNA_URL: url(api),
      ...(modo === "simulada" && { API_URL: url(api), WEB_URL: url(web) }),
    },
  },
];

export default defineConfig({
  testDir: "testes",
  testMatch: ["**/acesso.e2e.spec.ts", "**/simulados.e2e.spec.ts"],
  globalSetup: "./testes/acesso-preparar.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report-e2e-acesso" }]]
    : "list",
  outputDir: "test-results-e2e-acesso",
  use: {
    baseURL: url(COM_GOOGLE.web),
    viewport: { width: 1280, height: 800 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  },
  webServer: [
    ...pilha(COM_GOOGLE, "com-google"),
    ...pilha(SEM_GOOGLE, "sem-google"),
    ...pilha(SIMULADA, "simulada"),
  ],
});
