import { createHash, randomUUID } from "node:crypto";
import { extrairCodigosDoTexto } from "./codigos.ts";
import { formatarReferencia, referenciaArtigo, referenciaSecao } from "./referencia.ts";
import type { FonteOficial, ReferenciaLegal, TrechoCorpusGravado } from "./tipos.ts";

type BlocoLei = {
  referencia: ReferenciaLegal;
  texto: string;
  ordem: number;
};

const rxArtigo = /^\s*Art\s*\.\s*(\d+)\s*([º°o]?)?.?\s*(.*)$/m;

const rxParagrafo = /^\s*§\s*(\d+)\s*([º°o]?)\s*(?:\.|-)?\s*(.*)$/m;

// Títulos de anexo, livro e título vêm em maiúsculas na lei. Sem diferenciar caixa, uma quebra de linha que
// deixa "Anexo I desta Lei..." no começo da linha cortava o artigo no meio (o art. 125 terminava em "no").
const rxAnexo = /^\s*ANEXO\s+([IVXLCDM\d]+)\b(.*)$/m;

const rxLivro = /^\s*LIVRO\s+([IVXLCDM\d]+)\b.*$/m;

const rxTituloCap = /^\s*T[ÍI]TULO\s+([IVXLCDM\d]+)\b.*$/m;

// Capítulo, seção e subseção: a linha só com o rótulo ("CAPÍTULO II", "Seção IX") e, na seguinte, o nome. Os
// dois ficam fora do texto do artigo anterior (o art. 136 terminava com "Seção IX Dos Produtos...").
const rxSubdivisao = /^\s*(?:CAP[ÍI]TULO|Se[çc][ãa]o|Subse[çc][ãa]o)\s+[IVXLCDM]+(?:-[A-Z])?\s*$/;

const contextoAtual = (ctx: {
  norma: string;
  livro?: string;
  titulo?: string;
  capitulo?: string;
  anexo?: string;
  artigo?: number;
  paragrafo?: number;
}): ReferenciaLegal => ({
  norma: ctx.norma,
  ...(ctx.livro ? { livro: ctx.livro } : {}),
  ...(ctx.titulo ? { titulo: ctx.titulo } : {}),
  ...(ctx.capitulo ? { capitulo: ctx.capitulo } : {}),
  ...(ctx.anexo ? { anexo: ctx.anexo } : {}),
  ...(ctx.artigo !== undefined ? { artigo: ctx.artigo } : {}),
  ...(ctx.paragrafo !== undefined ? { paragrafo: ctx.paragrafo } : {}),
});

const prepararTextoLegislativo = (texto: string): string =>
  texto
    .replace(/^(\s*Art)\s*\.\s*\r?\n\s*(\d+)([º°o]?)/gm, "$1. $2$3")
    .replace(/^(\s*§)\s*\r?\n\s*(\d+)([º°o]?)/gm, "$1 $2$3");

const segmentarLei = (norma: string, texto: string): BlocoLei[] => {
  const linhas = prepararTextoLegislativo(texto).split("\n");
  const blocos: BlocoLei[] = [];
  const ctx: {
    norma: string;
    livro?: string;
    titulo?: string;
    capitulo?: string;
    anexo?: string;
    artigo?: number;
    paragrafo?: number;
  } = { norma };

  let buffer: string[] = [];
  let referencia: ReferenciaLegal = { norma };
  let ordem = 0;

  const flush = () => {
    const corpo = buffer.join("\n").trim();
    if (!corpo) {
      buffer = [];
      return;
    }
    blocos.push({ referencia: { ...referencia }, texto: corpo, ordem: ordem++ });
    buffer = [];
  };

  let pularNome = false;
  for (const linha of linhas) {
    if (rxSubdivisao.test(linha)) {
      flush();
      ctx.artigo = undefined;
      ctx.paragrafo = undefined;
      referencia = contextoAtual(ctx);
      pularNome = true;
      continue;
    }
    if (pularNome && linha.trim() && !rxArtigo.test(linha)) {
      pularNome = false;
      continue;
    }
    if (linha.trim()) pularNome = false;

    const liv = linha.match(rxLivro);
    if (liv) {
      flush();
      ctx.livro = liv[1];
      ctx.titulo = undefined;
      ctx.capitulo = undefined;
      ctx.anexo = undefined;
      ctx.artigo = undefined;
      ctx.paragrafo = undefined;
      referencia = contextoAtual(ctx);
      continue;
    }

    const tit = linha.match(rxTituloCap);
    if (tit) {
      flush();
      ctx.titulo = tit[1];
      ctx.capitulo = undefined;
      ctx.anexo = undefined;
      ctx.artigo = undefined;
      ctx.paragrafo = undefined;
      referencia = contextoAtual(ctx);
      continue;
    }

    const anx = linha.match(rxAnexo);
    if (anx) {
      flush();
      ctx.anexo = anx[1]?.trim();
      ctx.artigo = undefined;
      ctx.paragrafo = undefined;
      referencia = contextoAtual(ctx);
      const resto = (anx[2] ?? "").trim();
      if (resto) buffer.push(resto);
      continue;
    }

    const art = linha.match(rxArtigo);
    if (art) {
      flush();
      ctx.artigo = Number(art[1]);
      ctx.paragrafo = undefined;
      referencia = referenciaArtigo(norma, ctx.artigo);
      const resto = (art[3] ?? "").trim();
      if (resto) buffer.push(resto);
      continue;
    }

    const par = linha.match(rxParagrafo);
    if (par && ctx.artigo !== undefined) {
      flush();
      ctx.paragrafo = Number(par[1]);
      referencia = referenciaArtigo(norma, ctx.artigo, ctx.paragrafo);
      const resto = (par[3] ?? "").trim();
      if (resto) buffer.push(resto);
      continue;
    }

    buffer.push(linha);
  }

  flush();

  if (blocos.length === 0 && texto.trim()) {
    blocos.push({ referencia: { norma }, texto: texto.trim(), ordem: 0 });
  }

  return blocos;
};

const segmentarBlocos = (norma: string, texto: string, tamanho = 1_800): BlocoLei[] => {
  const paragrafos = texto
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const blocos: BlocoLei[] = [];
  let buffer = "";
  let ordem = 0;
  let idxSecao = 1;

  const flush = (titulo: string, corpo: string) => {
    const ref = referenciaSecao(norma, titulo);
    blocos.push({ referencia: ref, texto: corpo.trim(), ordem: ordem++ });
  };

  for (const p of paragrafos) {
    const cabecalho = p.match(/^(?:\d+(?:\.\d+)*\.?\s+)?([A-ZÁÉÍÓÚÃÕÇ][\wÁÉÍÓÚÃÕÇ\s\-–—]{4,80})$/);
    if (cabecalho && p.length < 120) {
      if (buffer.trim()) {
        flush(`Parte ${idxSecao}`, buffer);
        idxSecao++;
        buffer = "";
      }
      buffer = `${p}\n`;
      continue;
    }

    const candidato = buffer ? `${buffer}\n\n${p}` : p;
    if (candidato.length > tamanho && buffer.trim()) {
      flush(`Parte ${idxSecao}`, buffer);
      idxSecao++;
      buffer = p;
    } else {
      buffer = candidato;
    }
  }

  if (buffer.trim()) flush(`Parte ${idxSecao}`, buffer);

  if (blocos.length === 0 && texto.trim()) {
    blocos.push({ referencia: { norma }, texto: texto.trim(), ordem: 0 });
  }

  return blocos;
};

export const segmentarTexto = (fonte: FonteOficial, texto: string): BlocoLei[] => {
  if (fonte.segmentador === "lei") return segmentarLei(fonte.norma, texto);
  return segmentarBlocos(fonte.norma, texto);
};

export const trechosDeTexto = (
  documentoId: string,
  fonte: FonteOficial,
  texto: string,
): TrechoCorpusGravado[] => {
  const blocos = segmentarTexto(fonte, texto);
  return blocos.map((b) => {
    const referenciaRotulo = formatarReferencia(b.referencia);
    const id = createHash("sha256")
      .update(`${documentoId}:${b.ordem}:${referenciaRotulo}`)
      .digest("hex")
      .slice(0, 32);
    return {
      id,
      documentoId,
      ordem: b.ordem,
      referencia: b.referencia,
      referenciaRotulo,
      texto: b.texto,
      codigos: extrairCodigosDoTexto(b.texto),
    };
  });
};

/** Garante IDs únicos se o hash colidir (extremamente improvável). */
export const garantirIdsTrechos = (trechos: TrechoCorpusGravado[]): TrechoCorpusGravado[] => {
  const vistos = new Set<string>();
  return trechos.map((t) => {
    if (!vistos.has(t.id)) {
      vistos.add(t.id);
      return t;
    }
    return { ...t, id: randomUUID().replaceAll("-", "") };
  });
};
