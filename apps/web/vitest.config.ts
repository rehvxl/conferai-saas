import { defineConfig } from "vitest/config";

// Só os testes unitários de lógica pura; os `*.spec.ts` de `testes/` são do Playwright.
export default defineConfig({
  test: { include: ["componentes/**/*.test.ts", "dominio/**/*.test.ts"] },
});
