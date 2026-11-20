import { PassThrough } from "node:stream";
import archiver from "archiver";
import { LEIA_ME_EXPORTACAO } from "./leia-me.ts";

export const montarZipExportacao = (partes: Record<string, unknown>) =>
  new Promise<Uint8Array>((resolver, rejeitar) => {
    const saida = new PassThrough();
    const pedacos: Uint8Array[] = [];
    saida.on("data", (p) => pedacos.push(p as Uint8Array));
    saida.on("end", () => resolver(Buffer.concat(pedacos)));
    saida.on("error", rejeitar);

    const zip = archiver("zip", { zlib: { level: 6 } });
    zip.on("error", rejeitar);
    zip.pipe(saida);
    zip.append(LEIA_ME_EXPORTACAO, { name: "LEIA-ME.txt" });
    for (const [modulo, dados] of Object.entries(partes)) {
      zip.append(`${JSON.stringify(dados, null, 2)}\n`, { name: `${modulo}.json` });
    }
    void zip.finalize();
  });
