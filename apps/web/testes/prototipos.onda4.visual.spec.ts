import { expect, type Page, test } from "@playwright/test";
import { telas, urlDoEstado } from "../prototipo/rotas";

test.skip(
  process.platform !== "linux",
  "As referências são de Linux. Rode `pnpm --filter @conferai/web prototipos:visual` (Docker).",
);

// Regressão visual das telas da onda 4 que carregam o desenho: uma por grupo, nos dois temas em 1280 px,
// e as que mudam de forma no celular em 390 px (tema claro). As demais telas e estados têm o axe.
const desktop = ["C6", "P7", "P8c", "L1c", "T7"];
const celular = ["C6", "L1c", "T7"];

const abrir = async (page: Page, id: string) => {
  const t = telas.find((x) => x.id === id);
  if (!t) throw new Error(`Tela ${id} fora do manifesto`);
  await page.goto(urlDoEstado(t.rota, "completo"), { waitUntil: "load" });
  // `?em=` dentro do intervalo vira `?versao=`; com `tabelas/loading.tsx` o redirect é navegação no cliente, depois do load.
  if (urlDoEstado(t.rota, "completo").includes("em="))
    await page.waitForURL((u) => !u.searchParams.has("em"), { timeout: 3000 }).catch(() => {});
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
  test.describe(`visual onda 4, ${nome}, 1280 px`, () => {
    test.use({ colorScheme });
    for (const id of desktop) {
      test(id, async ({ page }) => {
        await abrir(page, id);
        await expect(page).toHaveScreenshot(`${id}-${nome}-1280.png`, { fullPage: true });
      });
    }
  });
}

test.describe("visual onda 4, claro, 390 px", () => {
  test.use({ colorScheme: "light", viewport: { width: 390, height: 844 } });
  for (const id of celular) {
    test(id, async ({ page }) => {
      await abrir(page, id);
      await expect(page).toHaveScreenshot(`${id}-claro-390.png`, { fullPage: true });
    });
  }
});
