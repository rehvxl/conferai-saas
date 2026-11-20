export type TrechoNoPrompt = {
  trechoId: string;
  documento: string;
  referencia: string;
  texto: string;
  url?: string;
};

export type CandidatoClassTrib = {
  codigo: string;
  descricao: string;
  cst: string;
};

export type EntradaModeloIA = {
  descricao: string;
  ncm?: string;
  nbs?: string;
  unidade?: string;
  versaoTabelasId: string;
  trechosLegais: TrechoNoPrompt[];
  candidatosCClassTrib: CandidatoClassTrib[];
};

export type FundamentoCitado = {
  trechoId: string;
  trecho: string;
};

export type SaidaModeloIA = {
  ncm?: string;
  nbs?: string;
  cst: string;
  cClassTrib: string;
  confianca: number;
  justificativa: string;
  fundamentos: FundamentoCitado[];
};

export type ResultadoChamadaModelo = SaidaModeloIA & {
  modelo: string;
  tokensEntrada: number;
  tokensSaida: number;
  tokensCacheLidos: number;
  custoEstimadoUsd: number;
};

export type PortaModeloIA = {
  sugerir(entrada: EntradaModeloIA): Promise<ResultadoChamadaModelo>;
};
