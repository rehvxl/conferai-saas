import { expect, test } from "@playwright/test";
import { telas, urlDoEstado } from "../prototipo/rotas";

test.skip(
  process.platform !== "linux",
  "As referências são de Linux. Rode `pnpm --filter @conferai/web prototipos:visual` (Docker).",
);

// Regressão visual da onda 3 (issue #18): as telas que carregam o desenho da Auditoria, nos dois temas
// em 1280 px, e as que mudam de forma no celular em 390 px (tema claro). As demais têm o axe.
const desktop = ["U1", "U2", "U3", "U3p", "U3r", "U3v", "U3e", "U4", "U5"];
const celular = ["U1", "U3", "U3p"];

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
  test.describe(`visual, onda 3, ${nome}, 1280 px`, () => {
    test.use({ colorScheme });
    for (const id of desktop) {
      test(id, async ({ page }) => {
        await abrir(page, id);
        await expect(page).toHaveScreenshot(`${id}-${nome}-1280.png`, { fullPage: true });
      });
    }
  });
}

test.describe("visual, onda 3, claro, 390 px", () => {
  test.use({ colorScheme: "light", viewport: { width: 390, height: 844 } });
  for (const id of celular) {
    test(id, async ({ page }) => {
      await abrir(page, id);
      await expect(page).toHaveScreenshot(`${id}-claro-390.png`, { fullPage: true });
    });
  }
});
