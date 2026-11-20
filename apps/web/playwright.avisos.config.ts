import { defineConfig } from "@playwright/test";
import { PORTA_DA_WEB } from "./testes/e2e-portas";

// E2e da central de avisos (N1): a mesma pilha real do `playwright.e2e.config.ts` (`testes/e2e-preparar.ts`), só
// com este spec. As configs rodam em sequência no job `e2e`, cada uma com a sua pilha, então reaproveitam as portas.
export default defineConfig({
  testDir: "testes",
  testMatch: "**/e2e.avisos.spec.ts",
  globalSetup: "./testes/e2e-preparar.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report-e2e-avisos" }]]
    : "list",
  outputDir: "test-results-e2e-avisos",
  use: {
    baseURL: `http://localhost:${PORTA_DA_WEB}`,
    viewport: { width: 1280, height: 800 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  },
});
