import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { telas as todasAsTelas, urlDoEstado } from "../prototipo/rotas";

// Telas ligadas à API (`comApi`) têm o e2e próprio, com backend.
const telas = todasAsTelas.filter((t) => !t.comApi);

// axe com as regras WCAG 2.0, 2.1 e 2.2 de nível A e AA em toda tela e estado dos protótipos, nos dois
// temas, em 1280 (desktop) e 390 px (celular). A lista de telas vem do manifesto: tela nova entra em
// `prototipo/rotas.ts` e passa a ser conferida sem mais nada.
const temas = [
  ["claro", "light"],
  ["escuro", "dark"],
] as const;
const larguras = [
  { nome: "desktop", largura: 1280, todosOsEstados: true },
  { nome: "celular", largura: 390, todosOsEstados: false },
] as const;

const abrir = async (page: Page, url: string) => {
  await page.goto(url, { waitUntil: "load" });
  // `?em=` dentro do intervalo vira `?versao=`; com `tabelas/loading.tsx` o redirect é navegação no cliente, depois do load.
  if (url.includes("em="))
    await page.waitForURL((u) => !u.searchParams.has("em"), { timeout: 3000 }).catch(() => {});
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
};

for (const [nomeDoTema, colorScheme] of temas) {
  for (const l of larguras) {
    test.describe(`${nomeDoTema}, ${l.nome}`, () => {
      test.use({
        colorScheme,
        viewport: { width: l.largura, height: l.largura === 390 ? 844 : 800 },
      });
      for (const t of telas) {
        for (const estado of l.todosOsEstados ? t.estados : ["completo"]) {
          test(`axe, ${nomeDoTema}, ${l.largura}px: ${t.id} ${t.titulo}, ${estado}`, async ({
            page,
          }) => {
            await abrir(page, urlDoEstado(t.rota, estado));
            const r = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
              .analyze();
            expect(
              r.violations.map((v) => ({
                regra: v.id,
                nos: v.nodes.map((n) => n.target.join(" ")),
              })),
            ).toEqual([]);
          });
        }
      }
    });
  }
}

// Sem rolagem horizontal da página: tabelas rolam dentro da região focável, nunca o corpo (DESIGN.md).
// `overflow-x: clip` no corpo esconde a sobra de `scrollWidth`, então a conta é por elemento: nada
// passa da borda direita da janela, a não ser dentro de uma região que rola.
test.describe("celular, nada passa da borda da janela", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const t of telas) {
    test(`${t.id} ${t.titulo}`, async ({ page }) => {
      await abrir(page, t.rota);
      const fora = await page.evaluate(() => {
        const rola = (e: Element | null) => {
          for (let a = e?.parentElement; a; a = a.parentElement) {
            const o = getComputedStyle(a).overflowX;
            if (o === "auto" || o === "scroll") return true;
          }
          return false;
        };
        return [...document.querySelectorAll("body *")]
          .filter((e) => {
            const c = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            return (
              r.width > 0 &&
              c.position !== "fixed" &&
              c.visibility !== "hidden" &&
              r.right > window.innerWidth + 1 &&
              !rola(e)
            );
          })
          .slice(0, 5)
          .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)}`);
      });
      expect(fora).toEqual([]);
    });
  }
});
