#!/usr/bin/env node
// Rasteriza os favicons de cada opção em 16 e 32 px (claro e escuro) em <opção>/previas/, para a página mostrar o pixel.
// Precisa de puppeteer-core e do Chrome: PUPPETEER_CORE=/caminho/para/puppeteer-core node ferramentas/rasterizar.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { opcoes } from "./opcoes.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
// biome-ignore lint/suspicious/noUndeclaredEnvVars: ferramenta local, fora do Turborepo
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// biome-ignore lint/suspicious/noUndeclaredEnvVars: ferramenta local, fora do Turborepo
const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER_CORE || "puppeteer-core");
const b = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
for (const o of opcoes) {
  mkdirSync(join(RAIZ, o.slug, "previas"), { recursive: true });
  for (const tema of ["claro", "escuro"]) {
    const svg = readFileSync(
      join(RAIZ, o.slug, tema === "claro" ? "favicon.svg" : "favicon-escuro.svg"),
      "utf8",
    );
    for (const n of [16, 32]) {
      const p = await b.newPage();
      await p.setViewport({ width: n, height: n, deviceScaleFactor: 1 });
      await p.setContent(
        `<body style="margin:0;background:${o.paleta[tema].papel}"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" width="${n}" height="${n}" style="display:block">`,
      );
      await p.screenshot({
        path: join(RAIZ, o.slug, "previas", `favicon-${n}-${tema}.png`),
        clip: { x: 0, y: 0, width: n, height: n },
      });
      await p.close();
    }
  }
}
await b.close();
