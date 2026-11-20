import type { ErroDetalhe } from "./erros.ts";
import type { CodigoRegimeApuracao, RegraAliquota, TipoAliquota } from "./tabelas.ts";
import type { Txt } from "./util.ts";

// ─── Entrada ───────────────────────────────────────────────────────────────

/** Par de alíquotas efetivas em pontos percentuais, como texto (as 28 casas do PGDAS-D não cabem em `number`). */
export interface ParAliquotasEntrada {
  pCBSSN?: Txt;
  pIBSSN?: Txt;
}
export interface AnexoComIssEntrada extends ParAliquotasEntrada {
  /** Par usado quando o ISS não entra no cálculo do Simples. Ausente: vale o par com redistribuição, com aviso. */
  semRedistribuicaoISS?: ParAliquotasEntrada | null;
}

/**
 * A linha de alíquotas efetivas do contribuinte no período, **informada por quem chama**: é a mesma linha que o
 * PGDAS-D publica. O motor não calcula a alíquota efetiva (RBT12, faixa, dedução): ver `AVISO_PGDAS_D`.
 */
export interface AliquotasEfetivas {
  fatorR?: boolean | null;
  impedimentoSublimite?: boolean | null;
  anexoI?: ParAliquotasEntrada | null;
  anexoII?: ParAliquotasEntrada | null;
  anexoIII?: AnexoComIssEntrada | null;
  anexoIV?: AnexoComIssEntrada | null;
  anexoV?: AnexoComIssEntrada | null;
}

export interface ItemSimples {
  numero?: number | null;
  cAtivSN?: Txt;
  cClassTrib?: Txt;
  nbs?: Txt;
  ncm?: Txt;
  baseCalculo?: Txt;
  valorImpostoSeletivo?: Txt;
  tribISSQN?: Txt;
  tpRetISSQN?: Txt;
  tpBM?: Txt;
}

export interface OperacaoSimples {
  id?: Txt;
  versao?: Txt;
  /** Data do fato gerador (`AAAA-MM-DD`): rege todas as vigências. */
  data?: Txt;
  tpDoc?: Txt;
  CRT?: Txt;
  tpRegimeIBSCBS?: Txt;
  opSimpNac?: Txt;
  regApIBSCBSSN?: Txt;
  regApTribSN?: Txt;
  tpEnteGov?: Txt;
  aliquotasEfetivas?: AliquotasEfetivas | null;
  itens?: (ItemSimples | null)[] | null;
}

// ─── Saída (mesmas chaves do JSON do JAR) ──────────────────────────────────

export type EstadoItem =
  | "CALCULADO"
  | "NAO_CALCULADO"
  | "NAO_IMPLEMENTADO"
  | "INCONSISTENCIA_ENTRADA"
  | "FALHA_TECNICA";
export type CodigoMotivoNaoCalculo =
  | "REGIME_SOMENTE_RECEITA"
  | "CATIVSN_AUSENTE"
  | "CATIVSN_DESCONHECIDO"
  | "CATIVSN_INADMISSIVEL_NO_DOCUMENTO"
  | "ANEXO_SEM_ALIQUOTA_CBS";
export type MotivoResolucao =
  | "RESOLVIDA"
  | "ATIVIDADE_SEM_ANEXO"
  | "ATIVIDADE_DESCONHECIDA"
  | "ANEXO_SEM_ALIQUOTA"
  | "ATIVIDADE_INADMISSIVEL_NO_DOCUMENTO"
  | "FATOR_R_AUSENTE"
  | "ITEM_NAO_IMPLEMENTADO";

export interface TributosSimples {
  vRBSNitem: string;
  tpRBSN: number;
  tpRBSNDescricao: string;
  vBC?: string;
  pIBSSN?: string;
  vIBSSN?: string;
  vIBSPendSusp?: string;
  pCBSSN?: string;
  vCBSSN?: string;
  vCBSPendSusp?: string;
  IS?: { valor: string };
  totalItem?: string;
  memoriaCalculo?: { cbs: string; ibs?: string };
}

export interface ObjetoSimples {
  nObj: number;
  estadoItem: EstadoItem;
  motivoEstado?: { codigo: CodigoMotivoNaoCalculo; descricao: string };
  tribCalc?: TributosSimples;
  erros?: ErroDetalhe[];
}

export interface ResolucaoAliquotaItem {
  numero: number | null;
  cAtivSN: string | null;
  anexoAplicado: string | null;
  tipoAliquota: TipoAliquota | null;
  regraAliquota: RegraAliquota | null;
  /** Texto recebido (ou lido), antes da compra governamental e do arredondamento do leiaute. */
  pIBSSN: string | null;
  pCBSSN: string | null;
  motivo: MotivoResolucao;
  avisos: string[];
}

export interface ResolucaoAliquotas {
  fatorR: boolean | null;
  indSublimite: boolean;
  itens: ResolucaoAliquotaItem[];
  avisos: string[];
}

export interface TotalSimples {
  vRBSNtot?: string;
  vBC?: string;
  vIBSSNtot?: string;
  vIBSSNtotPendSusp?: string;
  vCBSSNtot?: string;
  vCBSSNtotPendSusp?: string;
  totalIs?: string;
  totalTributos?: string;
}

/**
 * Aviso estruturado para a tela exibir: a alíquota efetiva do Simples Nacional (pelo RBT12) continua no PGDAS-D.
 * O motor usa a alíquota que quem chama informa, sem conferi-la contra a faixa do contribuinte.
 */
export interface CoberturaPgdasD {
  aliquotaEfetivaCoberta: false;
  aviso: string;
}

export const AVISO_PGDAS_D =
  "A alíquota efetiva do Simples Nacional (RBT12, faixa e dedução) não é calculada aqui: continua no PGDAS-D. " +
  "Este resultado usa as alíquotas efetivas de CBS e IBS informadas na entrada, sem conferi-las contra o " +
  "contribuinte; é uma simulação, não a apuração.";

export interface ResultadoSimples {
  oper: {
    data: string;
    tpDoc: string;
    CRT?: string;
    tpRegimeIBSCBS?: string;
    opSimpNac?: string;
    regApIBSCBSSN?: string;
    regApTribSN?: string;
    tpEnteGov?: string;
    regimeApuracao: CodigoRegimeApuracao;
  };
  /** Ausente no regime `SOMENTE_RECEITA` (os itens só levam a receita bruta). */
  resolucaoAliquotas?: ResolucaoAliquotas;
  objetos: ObjetoSimples[];
  total?: TotalSimples;
  /** O que o motor não cobre: a alíquota efetiva do PGDAS-D. Sempre presente. */
  pgdasD: CoberturaPgdasD;
  /** Versão das tabelas recebida (o `X-CALC-DB-VERSION` do JAR). */
  versaoTabelas?: string;
}
