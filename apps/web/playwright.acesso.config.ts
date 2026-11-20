import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";
import { COM_GOOGLE, SEM_GOOGLE } from "./testes/e2e-portas";

// Ponta a ponta do acesso (issues #20 e #21) com a pilha de verdade: API (Hono + Better Auth) sobre Postgres, e-mail no Mailpit e a web
// pelo build de produção (`next build`). Precisa de Postgres e Mailpit no ar (`docker compose up -d`, ou os
// `services` do CI): `DATABASE_URL`, `SMTP_URL` e `MAILPIT_URL` mudam os endereços padrão do compose.
//
// Duas pilhas, uma por jeito de configurar o login com Google: a principal tem credenciais de mentira (o
// botão aparece e o teste confere o redirecionamento ao Google sem chamá-lo) e a outra não tem nenhuma (o
// botão some). A troca do código do Google, o vínculo e o aceite dos termos são do teste da API, com o
// Google simulado.
// As portas vivem em `testes/e2e-portas.ts`, junto das do e2e da pilha real.
export { COM_GOOGLE, SEM_GOOGLE };

const url = (porta: number) => `http://localhost:${porta}`;

type Servidores = Extract<NonNullable<PlaywrightTestConfig["webServer"]>, unknown[]>;

const pilha = ({ web, api }: typeof COM_GOOGLE, google: boolean): Servidores => [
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
      GOOGLE_CLIENT_ID: google ? "e2e-id.apps.googleusercontent.com" : "",
      GOOGLE_CLIENT_SECRET: google ? "e2e-segredo" : "",
    },
  },
  {
    command: `pnpm exec next start -p ${web}`,
    url: `${url(web)}/entrar`,
    reuseExistingServer: false,
    env: { API_INTERNA_URL: url(api) },
  },
];

export default defineConfig({
  testDir: "testes",
  testMatch: "**/acesso.e2e.spec.ts",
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
  webServer: [...pilha(COM_GOOGLE, true), ...pilha(SEM_GOOGLE, false)],
});
