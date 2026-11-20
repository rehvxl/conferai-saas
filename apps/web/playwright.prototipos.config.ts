import { defineConfig } from "@playwright/test";

// Protótipos das telas da onda 1 (issue #15): rotas reais do Next, servidas pelo build de produção
// (`next build`). Axe nos dois temas em 1280 e 390 px, teclado e regressão visual. As imagens de
// referência são de Linux (CI e o contêiner de `scripts/visual-prototipos-docker.sh`).
export default defineConfig({
  testDir: "testes",
  testMatch: "**/prototipos.*.spec.ts",
  snapshotPathTemplate: "{testDir}/referencias-prototipos/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report-prototipos" }]]
    : "list",
  outputDir: "test-results-prototipos",
  use: {
    baseURL: "http://localhost:61001",
    viewport: { width: 1280, height: 800 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  },
  expect: {
    // O Docker em Mac com Apple Silicon emula x64 e estoura os 5 s padrão em página longa.
    timeout: 20_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide" },
  },
  webServer: {
    command: "pnpm exec next start -p 61001",
    url: "http://localhost:61001/prototipos",
    reuseExistingServer: !process.env.CI,
  },
});
