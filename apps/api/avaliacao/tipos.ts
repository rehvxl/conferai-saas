import type { ClassificacaoAvulsaEntrada } from "@conferai/contratos";

export type EsperadoGabarito = {
  cClassTrib: string;
  cst: string;
  ncmNbs?: string;
};

export type CasoGabarito = {
  id: string;
  entrada: ClassificacaoAvulsaEntrada;
  esperado: EsperadoGabarito;
  origem: string;
  caminhoEsperado: "regra" | "ia";
};

export type ResultadoCaso = {
  caso: CasoGabarito;
  obtido: {
    origem: "regra" | "ia";
    cClassTrib: string;
    cst: string;
    ncmNbs: string;
    aRevisar: boolean;
    confiancaNumerica?: number;
    custoEstimadoUsd?: number;
  };
  acertouCClassTrib: boolean;
  acertouCst: boolean;
  tempoMs: number;
  erro?: string;
};

export type ResumoMetricas = {
  total: number;
  acertosCClassTrib: number;
  acertosCst: number;
  taxaAcertoCClassTrib: number;
  taxaAcertoCst: number;
  taxaARevisar: number;
  taxaARevisarEntreErrados: number;
  confiancaMediaAcertos: number | null;
  confiancaMediaErros: number | null;
  custoUsdTotal: number;
  tempoMsTotal: number;
  porCaminhoEsperado: {
    regra: { total: number; acertos: number };
    ia: { total: number; acertos: number };
  };
  erros: number;
};
