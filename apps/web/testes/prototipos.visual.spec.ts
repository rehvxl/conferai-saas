import { expect, test } from "@playwright/test";
import { telas, urlDoEstado } from "../prototipo/rotas";

test.skip(
  process.platform !== "linux",
  "As referências são de Linux. Rode `pnpm --filter @conferai/web prototipos:visual` (Docker).",
);

// Regressão visual das telas que carregam o desenho: uma por grupo, nos dois temas em 1280 px, e as
// que mudam de forma no celular em 390 px (tema claro). As demais telas e estados têm o axe.
const desktop = ["A4", "E1", "E3", "I1p", "I2b", "S4", "T5", "C2", "AD1b"];
const celular = ["A4", "E1", "I1p", "S4"];

const abrir = async (page: import("@playwright/test").Page, id: string) => {
  const t = telas.find((x) => x.id === id);
  if (!t) throw new Error(`Tela ${id} fora do manifesto`);
  await page.goto(urlDoEstado(t.rota, "completo"), { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    Promise.all(
      [
        "400 1em 'Atkinson Hyperlegible Next Variable'",
        "600 1em 'Literata Variable'",
        "400 1em 'JetBrains Mono Variable'",
      ].map((f) => document.fonts.load(f, "AaÇãõ0123")),
    ),
  );
};

for (const [nome, colorScheme] of [
  ["claro", "light"],
  ["escuro", "dark"],
] as const) {
  test.describe(`visual, ${nome}, 1280 px`, () => {
    test.use({ colorScheme });
    for (const id of desktop) {
      test(id, async ({ page }) => {
        await abrir(page, id);
        await expect(page).toHaveScreenshot(`${id}-${nome}-1280.png`, { fullPage: true });
      });
    }
  });
}

test.describe("visual, claro, 390 px", () => {
  test.use({ colorScheme: "light", viewport: { width: 390, height: 844 } });
  for (const id of celular) {
    test(id, async ({ page }) => {
      await abrir(page, id);
      await expect(page).toHaveScreenshot(`${id}-claro-390.png`, { fullPage: true });
    });
  }
});
