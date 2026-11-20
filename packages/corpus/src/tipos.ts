export type TipoDocumentoCorpus = "lei" | "regulamento" | "nota_tecnica";

export type FormatoFonte = "html" | "pdf";

export type Segmentador = "lei" | "blocos";

export type FonteOficial = {
  id: string;
  titulo: string;
  tipo: TipoDocumentoCorpus;
  norma: string;
  url: string;
  formato: FormatoFonte;
  segmentador: Segmentador;
};

export type ReferenciaLegal = {
  norma: string;
  livro?: string;
  titulo?: string;
  capitulo?: string;
  secao?: string;
  artigo?: number;
  paragrafo?: number;
  inciso?: string;
  alinea?: string;
  anexo?: string;
  item?: string;
  subitem?: string;
};

export type DocumentoCorpusMeta = {
  id: string;
  titulo: string;
  tipo: TipoDocumentoCorpus;
  norma: string;
  urlFonte: string;
  capturadoEm: string;
  hashConteudo: string;
  arquivosTexto: string[];
};

export type DocumentoCorpusGravado = DocumentoCorpusMeta & {
  textoNormalizado: string;
};

export type TrechoCorpusGravado = {
  id: string;
  documentoId: string;
  ordem: number;
  referencia: ReferenciaLegal;
  referenciaRotulo: string;
  texto: string;
  codigos: string[];
};

export type ManifestoCorpusPersistido = {
  geradoEm: string;
  documentos: DocumentoCorpusMeta[];
};

export type ManifestoCorpus = ManifestoCorpusPersistido & {
  documentos: DocumentoCorpusGravado[];
  trechos: TrechoCorpusGravado[];
};

export type ResultadoBuscaTrecho = {
  trechoId: string;
  documentoId: string;
  norma: string;
  referenciaRotulo: string;
  referencia: ReferenciaLegal;
  texto: string;
  codigos: string[];
  relevancia: number;
};
