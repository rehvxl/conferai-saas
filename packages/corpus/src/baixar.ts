import { createHash } from "node:crypto";
import { extractText, getDocumentProxy } from "unpdf";
import { normalizarConteudoHtml, normalizarConteudoTexto } from "./normalizar.ts";
import type { FonteOficial } from "./tipos.ts";

const UA = "Mozilla/5.0 (compatible; ConferaiCorpus/1.0; +https://github.com/rehvxl/conferai-saas)";

export type ConteudoBaixado = {
  bytes: Buffer;
  hashConteudo: string;
  textoNormalizado: string;
};

const hashDe = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

const textoDePdf = async (bytes: Buffer): Promise<string> => {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n\n") : String(text);
};

export const baixarFonteOficial = async (fonte: FonteOficial): Promise<ConteudoBaixado> => {
  const res = await fetch(fonte.url, {
    headers: {
      "User-Agent": UA,
      Accept:
        fonte.formato === "pdf" ? "application/pdf,*/*" : "text/html,application/xhtml+xml,*/*",
    },
    redirect: "follow",
  });

  if (!res.ok) {
    throw new Error(`Falha ao baixar ${fonte.id} (${res.status}): ${fonte.url}`);
  }

  const bytes = Buffer.from(await res.arrayBuffer());
  const hashConteudo = hashDe(bytes);

  const decodificarHtml = (buf: Buffer): string => {
    const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    const win1252 = new TextDecoder("windows-1252").decode(buf);
    const substituicoes = (s: string) => (s.match(/�/g) ?? []).length;
    return substituicoes(win1252) <= substituicoes(utf8) ? win1252 : utf8;
  };

  let textoBruto: string;
  if (fonte.formato === "pdf") {
    textoBruto = await textoDePdf(bytes);
  } else {
    textoBruto = normalizarConteudoHtml(decodificarHtml(bytes));
  }

  const textoNormalizado = normalizarConteudoTexto(textoBruto);
  if (textoNormalizado.length < 80) {
    throw new Error(
      `Conteúdo muito curto após normalização (${fonte.id}, ${textoNormalizado.length} chars)`,
    );
  }

  return { bytes, hashConteudo, textoNormalizado };
};
