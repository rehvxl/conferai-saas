import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

const raiz = (pacote: string) => dirname(require.resolve(`${pacote}/package.json`));

const lerFonte = (pacote: string, arquivo: string) =>
  readFileSync(join(raiz(pacote), "files", arquivo));

export type FontesPdf = {
  display: Uint8Array;
  corpo: Uint8Array;
  mono: Uint8Array;
};

let cache: FontesPdf | null = null;

export const fontesPdf = (): FontesPdf => {
  if (!cache) {
    cache = {
      display: lerFonte("@fontsource-variable/literata", "literata-latin-wght-normal.woff2"),
      corpo: lerFonte(
        "@fontsource-variable/atkinson-hyperlegible-next",
        "atkinson-hyperlegible-next-latin-wght-normal.woff2",
      ),
      mono: lerFonte(
        "@fontsource-variable/jetbrains-mono",
        "jetbrains-mono-latin-wght-normal.woff2",
      ),
    };
  }
  return cache;
};
