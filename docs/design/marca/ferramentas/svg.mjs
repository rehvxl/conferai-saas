// Parte do gerador da marca (ver gerar.mjs).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ler, RAIZ, semFallback } from "./util.mjs";

// ---------- variantes dos SVGs ----------
export const VAR = /var\(--marca-(tinta|destaque|fundo|sobre),(#[0-9A-Fa-f]{6})\)/g;
export function variante(svg, mapa) {
  return svg.replace(VAR, (_, k) => mapa[k]);
}
export function escreverVariantes(o) {
  for (const f of ["logotipo", "simbolo", "favicon", "icone-app"]) {
    const svg = ler(o, `${f}.svg`);
    const ic = f === "icone-app";
    const t = o.paleta,
      i = o.icone;
    const mapas = {
      "": null,
      "-escuro": ic
        ? {
            fundo: i.escuro.fundo,
            sobre: i.escuro.sobre,
            destaque: i.escuro.destaque,
            tinta: i.escuro.sobre,
          }
        : {
            tinta: t.escuro.tinta,
            destaque: t.escuro.destaque,
            fundo: t.escuro.destaque,
            sobre: t.escuro.papel,
          },
      "-mono": {
        tinta: "#000000",
        destaque: ic ? "#FFFFFF" : "#000000",
        fundo: "#000000",
        sobre: "#FFFFFF",
      },
      "-mono-negativo": {
        tinta: "#FFFFFF",
        destaque: ic ? "#000000" : "#FFFFFF",
        fundo: "#FFFFFF",
        sobre: "#000000",
      },
    };
    for (const [suf, m] of Object.entries(mapas)) {
      if (!m) continue;
      writeFileSync(join(RAIZ, o.slug, `${f}${suf}.svg`), variante(svg, m));
    }
  }
}

// ---------- SVG inline ----------
export function inline(o, arquivo, cls = "", extra = "") {
  return semFallback(ler(o, arquivo))
    .replace(/<\?xml[^>]*>\s*/, "")
    .replace(/ role="img" aria-label="[^"]*"/, extra.includes("role=") ? "" : "$&")
    .replace("<svg ", `<svg class="${cls}" ${extra} `)
    .replace(/\n\s*<title>[^<]*<\/title>/, "");
}
export function construcao(o) {
  const svg = semFallback(ler(o, "logotipo.svg"));
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(/\s+/).map(Number);
  const miolo = svg
    .replace(/^[\s\S]*?<title>[^<]*<\/title>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const g = o.guias,
    pad = g.pad;
  const linhas = g.horiz
    .map(
      ([nome, ly]) =>
        `<line x1="${x}" y1="${ly}" x2="${x + w + pad * 0.6}" y2="${ly}" class="guia"/><text x="${x + w + pad * 0.7}" y="${ly + g.fonte * 0.35}" font-size="${g.fonte}" class="guia-rotulo">${nome}</text>`,
    )
    .join("");
  const colunas = g.vert
    .map((vx) => `<line x1="${vx}" y1="${y}" x2="${vx}" y2="${y + h}" class="guia"/>`)
    .join("");
  return `<svg class="construcao" viewBox="${x} ${y} ${w + pad * 2.2} ${h}" role="img" aria-label="Logotipo com as linhas de construção"><g class="marca-painel">${miolo}</g>${colunas}${linhas}</svg>`;
}
