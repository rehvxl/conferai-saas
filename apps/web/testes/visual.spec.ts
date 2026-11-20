import { expect, test } from "@playwright/test";
import { abrir, historiasDeComponentes, nomeDeArquivo, temas } from "./historias";

test.skip(
  process.platform !== "linux",
  "As referências são de Linux. Rode `pnpm --filter @conferai/web catalogo:visual` (Docker).",
);

for (const tema of temas) {
  for (const id of historiasDeComponentes) {
    test(`visual, ${tema}: ${id}`, async ({ page }) => {
      await abrir(page, id, tema);
      await expect(page).toHaveScreenshot(nomeDeArquivo(id, tema), { fullPage: true });
    });
  }
}
