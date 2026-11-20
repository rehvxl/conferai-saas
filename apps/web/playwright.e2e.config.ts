import { defineConfig } from "@playwright/test";
import { PORTA_DA_WEB } from "./testes/e2e-portas";

// Ponta a ponta das telas ligadas à API (issue #22): `next build` feito, e `testes/e2e-preparar.ts` sobe o
// Postgres de teste com a carga inicial, a API e o Next. Precisa de Docker e do banco oficial do oráculo
// (`pnpm --filter @conferai/motor exec bash oraculo/construir-jar.sh`, Java 25).
export default defineConfig({
  testDir: "testes",
  testMatch: "**/e2e.*.spec.ts",
  // A central de avisos tem a sua própria config (`playwright.avisos.config.ts`).
  testIgnore: "**/e2e.avisos.spec.ts",
  globalSetup: "./testes/e2e-preparar.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report-e2e" }]]
    : "list",
  outputDir: "test-results-e2e",
  use: {
    baseURL: `http://localhost:${PORTA_DA_WEB}`,
    viewport: { width: 1280, height: 800 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  },
});
