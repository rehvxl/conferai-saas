// Auditoria de acessibilidade com axe-core (WCAG 2.2 AA) nas páginas públicas, em claro e escuro, de
// 320 a 1920 px. Precisa de um servidor no ar: `pnpm --filter @conferai/web dev` (porta 3000) ou
// `next start`. Uso: node scripts/axe.mjs [urlBase]. Chrome: CHROME_PATH ou o do macOS.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import puppeteer from "puppeteer-core";

const base = process.argv[2] ?? "http://localhost:3000";
const rotas = ["/", "/precos"];
const temas = ["claro", "escuro"];
const larguras = [320, 375, 768, 1280, 1920];
const axeFonte = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const chrome =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
let violacoes = 0;
for (const rota of rotas) {
  for (const tema of temas) {
    for (const largura of larguras) {
      const pagina = await browser.newPage();
      await pagina.setViewport({ width: largura, height: 900 });
      await pagina.emulateMediaFeatures([
        { name: "prefers-color-scheme", value: tema === "escuro" ? "dark" : "light" },
      ]);
      // "load" e não "networkidle0": em produção o prefetch dos links mantém a rede ocupada.
      await pagina.goto(base + rota, { waitUntil: "load" });
      await pagina.evaluate(() => document.fonts.ready);
      await pagina.evaluate(axeFonte);
      const { violations } = await pagina.evaluate(() =>
        globalThis.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
          },
        }),
      );
      for (const v of violations) {
        violacoes += 1;
        console.log(
          `${rota} ${tema} ${largura}px: ${v.id} (${v.impact}) em ${v.nodes.length} nó(s): ${v.nodes[0].target.join(" ")}`,
        );
      }
      await pagina.close();
    }
  }
}
await browser.close();
console.log(violacoes === 0 ? "axe: nenhuma violação" : `axe: ${violacoes} violação(ões)`);
process.exit(violacoes === 0 ? 0 : 1);
