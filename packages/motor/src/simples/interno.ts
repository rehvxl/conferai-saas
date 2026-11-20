import { formatarAliquota, formatarMoeda, type Valor, ZERO } from "../decimal.ts";
import type { Data } from "../tabelas.ts";
import type { CodigoVsn } from "./codigosVsn.ts";
import { type ErroDetalhe, erroDetalhe } from "./erros.ts";
import type {
  Atividade,
  RegimeApuracao,
  RegraAliquota,
  TabelasSimples,
  TipoAliquota,
  VocabularioRegime,
} from "./tabelas.ts";
import type {
  CodigoMotivoNaoCalculo,
  EstadoItem,
  MotivoResolucao,
  ObjetoSimples,
  ResolucaoAliquotaItem,
} from "./tipos.ts";

// ─── Formatos ──────────────────────────────────────────────────────────────

export const FORMATO_ALIQUOTA = /^\d{1,3}(\.\d{1,34})?$/;
export const FORMATO_VALOR = /^\d{1,13}(\.\d{1,2})?$/;
export const DESCRICAO_FORMATO_ALIQUOTA =
  "até 3 dígitos inteiros e até 34 casas decimais, sem notação científica (ex.: 1.6839)";
export const DESCRICAO_FORMATO_VALOR =
  "até 13 dígitos inteiros e até 2 casas decimais, sem notação científica (ex.: 1000.00)";

export const agrupar = (inteira: string): string => inteira.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** `DecimalFormat("#,##0.00", pt-BR)` do JAR, HALF_EVEN. */
export function moedaBr(v: Valor | null): string {
  const [inteira = "0", fracao = "00"] = formatarMoeda(v ?? ZERO).split(".");
  return `${agrupar(inteira)},${fracao}`;
}

/** `DecimalFormat("#,##0.00##", pt-BR)` do JAR: 4 casas HALF_EVEN, no mínimo 2. */
export function percentualBr(v: Valor | null): string {
  const [inteira = "0", fracao = "00"] = formatarAliquota(v ?? ZERO).split(".");
  return `${agrupar(inteira)},${fracao}`;
}

// ─── Coletor de erros do item ──────────────────────────────────────────────

export class Coletor {
  readonly erros: ErroDetalhe[] = [];
  estado: EstadoItem = "CALCULADO";
  constructor(readonly index: number) {}

  erro(codigo: CodigoVsn, campo: string | null, detail: string): void {
    this.noPonteiro(
      codigo,
      campo === null ? `#/itens/${this.index}` : `#/itens/${this.index}/${campo}`,
      detail,
    );
  }

  noPonteiro(codigo: CodigoVsn, pointer: string, detail: string): void {
    if (this.estado === "CALCULADO") this.estado = "INCONSISTENCIA_ENTRADA";
    this.erros.push(erroDetalhe(codigo, pointer, detail));
  }

  naoImplementado(codigo: CodigoVsn, campo: string, detail: string): void {
    this.estado = "NAO_IMPLEMENTADO";
    this.erros.push(erroDetalhe(codigo, `#/itens/${this.index}/${campo}`, detail));
  }

  falhaTecnica(mensagem: string): void {
    this.estado = "FALHA_TECNICA";
    this.erros.push(erroDetalhe("FALHA_TECNICA", `#/itens/${this.index}`, mensagem));
  }

  get temErros(): boolean {
    return this.erros.length > 0;
  }
}

// ─── Operação ──────────────────────────────────────────────────────────────

export interface Aliq {
  valor: Valor;
  texto: string;
}
export interface Par {
  pCBSSN: Aliq | null;
  pIBSSN: Aliq | null;
}
export interface AnexoLinha {
  par: Par;
  sem: Par | null;
}
export interface Linha {
  fatorR: boolean | null;
  impedimentoSublimite: boolean;
  anexos: Record<string, AnexoLinha | null>;
}

export const NFSE_OPTANTES = new Set([3, 4]);

/**
 * Cálculo do IBS e da CBS do Simples Nacional (`POST .../simples-nacional/nao-assistido` do JAR): a linha de
 * alíquotas efetivas vem na entrada. Erros globais recusam a operação (`OperacaoSimplesRecusada`); erros por item
 * ficam no item, sem interromper os demais.
 */

export interface Contexto {
  data: Data;
  tpDoc: number;
  regime: RegimeApuracao;
  tpEnteGov: number | null;
  fatorTransicao: Valor | null;
  vocabulario: VocabularioRegime;
  admiteImpostoSeletivo: boolean;
  casasAliquota: number | null;
  siglaDfe: string | null;
  permiteNcmZero: boolean;
  tabelas: TabelasSimples;
  linha: Linha | null;
  situacoes: TabelasSimples["situacoesIssParAliquota"];
  fatosDaOperacao: Map<string, number>;
}

export interface ItemProcessado {
  objeto: ObjetoSimples;
  resolucao: ResolucaoAliquotaItem | null;
}

export interface AtividadeItem {
  cAtivSN: string | null;
  atividade: Atividade | null;
  admissivel: boolean;
}

export interface AliquotasItem {
  pIBSSN: Aliq | null;
  pCBSSN: Aliq | null;
  naoCalcular: boolean;
  resolucao: ResolucaoAliquotaItem | null;
}

export interface Escolha {
  anexo: string | null;
  tipoAliquota: TipoAliquota | null;
  regra: RegraAliquota | null;
  par: Par | null;
  parSemRedistribuicaoAusente: boolean;
  caminhoPar: string | null;
  motivo: MotivoResolucao;
}

export const ZERO_ALIQ: Aliq = { valor: ZERO, texto: "0" };
export interface AvaliacaoIss {
  tribISSQN: number | null;
  tpRetISSQN: number | null;
  tpBM: number | null;
  avisos: string[];
}

export interface MotivoEstado {
  codigo: CodigoMotivoNaoCalculo;
  descricao: string;
}

export interface ParValor {
  pIBSSN: Valor | null;
  pCBSSN: Valor | null;
}
