import type { Data, TabelasCbsIbs, Vigencia } from "../tabelas.ts";

export type VocabularioRegime = "CRT" | "NFSE";
export type DestinoValor = "DEVIDO" | "PENDENTE_SUSPENSO" | "ZERO";
export type RegraAliquota =
  | "DOCUMENTO"
  | "ATIVIDADE_NAO_TRIBUTADA"
  | "ANEXO_SEM_ISS"
  | "ISS_FORA_DO_SIMPLES"
  | "ATIVIDADE_SEM_ISS"
  | "ISS_NAO_INCIDE"
  | "ISENCAO_MUNICIPAL"
  | "ISS_RETIDO"
  | "PADRAO";
export type TipoAliquota =
  | "SEM_ALIQUOTA"
  | "PAR_UNICO"
  | "SEM_REDISTRIBUICAO"
  | "COM_REDISTRIBUICAO";
export type CodigoRegimeApuracao =
  | "SN_PLENO"
  | "SN_SUBLIMITE"
  | "PENDENTE"
  | "PENDENTE_SUBLIMITE"
  | "SOMENTE_RECEITA";

export interface Atividade extends Vigencia {
  id: number;
  ordem: number;
  cAtivSN: string;
  descricao: string;
  anexoSemFatorR: string | null;
  anexoComFatorR: string | null;
  rotulo: string;
  rotuloCurto: string;
  naoTributavel: boolean;
  issNoSimples: boolean;
  admiteBeneficioMunicipal: boolean;
}

export interface TipoDfe extends Vigencia {
  id: number;
  /** `TPDF_TIPO`: o `tpDoc` do leiaute (55, 65, 91...). */
  tipo: number;
  sigla: string;
  permiteNcmZero: boolean;
  possuiTratamentoCalculadora: boolean;
}

export interface TipoReceitaBruta extends Vigencia {
  codigo: number;
  descricao: string;
  compoeReceita: boolean;
  impostoSeletivoCompoeReceita: boolean;
  /** Fração da receita tributada (texto decimal, ex.: "0.5"). */
  fatorReceita: string;
  pendenteSuspenso: boolean;
  exigeAliquota: boolean;
  vedadoNaoTributavel: boolean;
  /** `null` = linha padrão (documentos com CRT); senão o vocabulário do documento. */
  vocabulario: VocabularioRegime | null;
}

export interface RegimeApuracao extends Vigencia {
  id: number;
  codigo: CodigoRegimeApuracao;
  calculaTributos: boolean;
  geraIbs: boolean;
  destinoDevido: DestinoValor | null;
  destinoPendenteSuspenso: DestinoValor | null;
}

/**
 * Recorte das tabelas oficiais de que o cálculo do Simples Nacional precisa. Os dados do Simples vêm do banco
 * do regime regular (V0047 a V0071), não do repositório do Simples. O motor não carrega nada: quem chama entrega
 * as tabelas da Versão vigente.
 */
export interface TabelasSimples {
  atividades: Atividade[]; // ATIVIDADE_SIMPLES_NACIONAL
  tiposDfe: TipoDfe[]; // TIPO_DFE
  tiposDfeAtividade: (Vigencia & { atividadeId: number; tipoDfeId: number })[]; // TIPO_DFE_ATIVIDADE_SIMPLES_NACIONAL
  tiposDfeCalculo: (Vigencia & {
    // TIPO_DFE_CALCULO_SIMPLES_NACIONAL
    tipoDfeId: number;
    vocabulario: VocabularioRegime;
    casasAliquota: number | null;
    maximoItens: number | null;
    admiteImpostoSeletivo: boolean;
  })[];
  tiposDfeClassificacao: (Vigencia & { classificacaoId: number; tipoDfeId: number })[]; // TIPO_DFE_CLASSIFICACAO
  regimes: RegimeApuracao[]; // REGIME_APURACAO_SIMPLES_NACIONAL
  enquadramentos: (Vigencia & {
    // ENQUADRAMENTO_REGIME_SIMPLES_NACIONAL
    vocabulario: VocabularioRegime;
    crt: number | null;
    tpRegimeIbsCbs: number | null;
    opSimpNac: number | null;
    regApIbsCbsSn: number | null;
    regimeId: number;
  })[];
  tiposReceitaBruta: TipoReceitaBruta[]; // TIPO_RECEITA_BRUTA_SIMPLES_NACIONAL
  transicoesCompraGov: (Vigencia & { fator: string })[]; // TRANSICAO_ALIQUOTA_COMPRA_GOV_SIMPLES_NACIONAL
  situacoesIssParAliquota: (Vigencia & {
    // SITUACAO_ISS_PAR_ALIQUOTA_SIMPLES_NACIONAL
    campo: string;
    valor: number;
    regra: RegraAliquota;
    tipoAliquota: TipoAliquota;
    ordem: number;
    id: number;
  })[];
  /** CLASSIFICACAO_TRIBUTARIA com o `tpRBSN` (`CLTR_TPRBSN`) e o vínculo com a situação tributária. */
  classificacoes: (Vigencia & {
    id: number;
    codigo: string;
    situacaoId: number;
    tpRBSN: number | null;
  })[];
  /** Recorte do regime regular que a classificação e a crítica de NCM/NBS usam. */
  tributos: TabelasCbsIbs["tributos"];
  situacoes: (Vigencia & { id: number })[];
  tributosSituacoes: TabelasCbsIbs["tributosSituacoes"];
  tratamentosClassificacoes: TabelasCbsIbs["tratamentosClassificacoes"];
  /** `possuiAjuste` marca o tratamento ainda não implementado (VSN-027). */
  tratamentos: (Vigencia & { id: number; possuiAjuste: boolean })[];
  ncmVigencias: (Vigencia & { codigo: string })[];
  nbsVigencias: (Vigencia & { codigo: string })[];
  ncmAplicavel: NonNullable<TabelasCbsIbs["ncmAplicavel"]>;
  excecoesNcmAplicavel: NonNullable<TabelasCbsIbs["excecoesNcmAplicavel"]>;
  nbsAplicavel: NonNullable<TabelasCbsIbs["nbsAplicavel"]>;
  excecoesNbsAplicavel: NonNullable<TabelasCbsIbs["excecoesNbsAplicavel"]>;
  /** Identificador da Versão das tabelas entregue (o JAR expõe `X-CALC-DB-VERSION`). */
  versaoTabelas?: string;
}

export type { Data, Vigencia };
