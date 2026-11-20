import { defineConfig } from "@playwright/test";

// Os testes rodam contra o build do Ladle (`pnpm catalogo:build`), servido por `ladle preview`.
// As imagens de referência da regressão visual são de Linux (CI e o contêiner de
// `scripts/visual-docker.sh`); em outro sistema o texto sai com serrilhado diferente.
export default defineConfig({
  testDir: "testes",
  // Protótipos e ponta a ponta têm configuração própria (playwright.prototipos.config.ts,
  // playwright.e2e.config.ts e playwright.acesso.config.ts).
  testIgnore: [
    "**/prototipos.*.spec.ts",
    "**/e2e.*.spec.ts",
    "**/acesso.e2e.spec.ts",
    "**/simulados.e2e.spec.ts",
  ],
  snapshotPathTemplate: "{testDir}/referencias/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:61000",
    viewport: { width: 1280, height: 800 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide" },
  },
  webServer: {
    command: "pnpm exec ladle preview -p 61000",
    url: "http://localhost:61000",
    reuseExistingServer: !process.env.CI,
  },
});
