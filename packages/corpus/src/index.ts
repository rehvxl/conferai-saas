export { baixarFonteOficial } from "./baixar.ts";
export { extrairCodigosDoTexto } from "./codigos.ts";
export { fontesOficiais } from "./fontes.ts";
export {
  caminhoManifesto,
  diretorioDados,
  ingestirFontes,
  lerManifestoLocal,
  type OpcoesIngestao,
} from "./ingestao.ts";
export { formatarReferencia } from "./referencia.ts";
export { segmentarTexto, trechosDeTexto } from "./segmentar.ts";
export type {
  DocumentoCorpusGravado,
  DocumentoCorpusMeta,
  FonteOficial,
  ManifestoCorpus,
  ManifestoCorpusPersistido,
  ReferenciaLegal,
  ResultadoBuscaTrecho,
  TipoDocumentoCorpus,
  TrechoCorpusGravado,
} from "./tipos.ts";
