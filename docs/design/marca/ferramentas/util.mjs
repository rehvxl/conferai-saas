// Parte do gerador da marca (ver gerar.mjs).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ler = (o, f) => readFileSync(join(RAIZ, o.slug, f), "utf8");
export const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export const fmt = (n) => n.toFixed(1).replace(".", ",");
export const aspas = (t) => t.replace(/"([^"]*)"/g, "“$1”");
export const hex = (h) => h.toLowerCase();
export const semFallback = (svg) =>
  svg.replace(/var\((--marca-[a-z]+),#[0-9A-Fa-f]{6}\)/g, "var($1)");
