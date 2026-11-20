import { ingestirFontes } from "../src/ingestao.ts";

const somenteIds = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const offline = process.argv.includes("--offline");

const manifesto = await ingestirFontes({
  somenteIds: somenteIds.length ? somenteIds : undefined,
  atualizarTexto: !offline,
});

console.log(
  `Corpus atualizado: ${manifesto.documentos.length} documento(s), ${manifesto.trechos.length} trecho(s). Manifesto em packages/corpus/dados/manifest.json`,
);
