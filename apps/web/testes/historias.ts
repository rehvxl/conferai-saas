import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

type Meta = { stories: Record<string, { name: string; levels: string[] }> };

// Lê as histórias do build do Ladle: o teste cobre toda história nova sem ninguém lembrar de listá-la.
const meta: Meta = JSON.parse(readFileSync("build/meta.json", "utf8"));

export const historias = Object.keys(meta.stories);
export const historiasDeComponentes = historias.filter((id) => id.startsWith("componentes--"));
export const temas = ["light", "dark"] as const;
export type Tema = (typeof temas)[number];

export const nomeDeArquivo = (id: string, tema: Tema) =>
  `${id
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9-]/gi, "_")}-${tema === "light" ? "claro" : "escuro"}.png`;

export const abrir = async (page: Page, id: string, tema: Tema = "light") => {
  await page.goto(`/?story=${encodeURIComponent(id)}&mode=preview&theme=${tema}`, {
    waitUntil: "domcontentloaded",
  });
  // Toda história renderiza uma <main> (Pagina); `data-storyloaded` do Ladle chega antes do conteúdo.
  await page.locator("main").first().waitFor();
  // Fontes carregadas: sem isso a medida do texto muda entre uma captura e outra.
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
