import type { ReferenciaLegal } from "./tipos.ts";

const rotulos = (r: ReferenciaLegal): string[] => {
  const partes: string[] = [r.norma];
  if (r.livro) partes.push(`Livro ${r.livro}`);
  if (r.titulo) partes.push(`Título ${r.titulo}`);
  if (r.capitulo) partes.push(`Capítulo ${r.capitulo}`);
  if (r.secao) partes.push(`Seção ${r.secao}`);
  if (r.anexo) partes.push(`Anexo ${r.anexo}`);
  if (r.artigo !== undefined) partes.push(`art. ${r.artigo}º`);
  if (r.paragrafo !== undefined) partes.push(`§ ${r.paragrafo}º`);
  if (r.inciso) partes.push(`inciso ${r.inciso}`);
  if (r.alinea) partes.push(`alínea ${r.alinea}`);
  if (r.item) partes.push(`item ${r.item}`);
  if (r.subitem) partes.push(`subitem ${r.subitem}`);
  return partes;
};

export const formatarReferencia = (r: ReferenciaLegal): string => rotulos(r).join(", ");

export const referenciaArtigo = (
  norma: string,
  artigo: number,
  paragrafo?: number,
): ReferenciaLegal => ({
  norma,
  artigo,
  ...(paragrafo !== undefined ? { paragrafo } : {}),
});

export const referenciaAnexo = (norma: string, anexo: string, item?: string): ReferenciaLegal => ({
  norma,
  anexo,
  ...(item ? { item } : {}),
});

export const referenciaSecao = (norma: string, titulo: string): ReferenciaLegal => ({
  norma,
  secao: titulo,
});
