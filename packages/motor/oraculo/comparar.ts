import {
  type EntradaCbsIbs,
  formatarAliquota,
  formatarMoeda,
  formatarQuantidade,
  type ResultadoCbsIbs,
  type ResultadoImpostoSeletivo,
  type ResultadoTributo,
  type TributacaoRegular,
  type TributoCompraGov,
  type TributoRegular,
} from "../src/index.ts";

/** Resultado de um item do jeito que o JAR serializa (strings já arredondadas na saída). */
export interface Esperado {
  vBC: string;
  vIBS: string;
  cbs: TributoSaida;
  ibsEstadual: TributoSaida;
  ibsMunicipal: TributoSaida;
  /** `gTribCompraGov`: alíquota e valor de cada tributo antes da redistribuição entre os entes. */
  compraGov: {
    cbs: CompraGovSaida;
    ibsEstadual: CompraGovSaida;
    ibsMunicipal: CompraGovSaida;
  } | null;
  /** `gTribRegular`: a tributação regular da suspensão. */
  tribRegular: {
    cst: string;
    cClassTrib: string;
    cbs: RegularSaida;
    ibsEstadual: RegularSaida;
    ibsMunicipal: RegularSaida;
  } | null;
  /** Grupo do Imposto Seletivo. `null` quando o item não calcula IS. */
  impostoSeletivo: ImpostoSeletivoSaida | null;
}
export interface ImpostoSeletivoSaida {
  cst: string;
  cClassTrib: string;
  vBC: string;
  pIS: string | null;
  pISEspec: string | null;
  adRem: string | null;
  uTrib: string | null;
  qTrib: string | null;
  vIS: string | null;
}
export interface RegularSaida {
  pAliqEfet: string;
  valor: string;
}
export interface CompraGovSaida {
  aliquota: string;
  valor: string;
}
export interface TributoSaida {
  aliquota: string;
  pRedAliq: string | null;
  pAliqEfet: string | null;
  /** `gDif`: percentual e valor diferidos. */
  dif: { pDif: string; vDif: string } | null;
  valor: string;
}

/** Entrada do motor mais a nomenclatura, que só o JAR exige para validar o vínculo com a classificação. */
export type EntradaCaso = EntradaCbsIbs & { ncm?: string; nbs?: string };
export interface Caso {
  id: string;
  entrada: EntradaCaso;
}
/** O JAR recusa o caso como "ainda não possui tratamento tributário implementado" (ajuste, monofasia). */
export const RECUSA_NAO_IMPLEMENTADO = "RECUSA_NAO_IMPLEMENTADO";

/** Recusa do JAR (HTTP 4xx) com a mensagem de `detail`, para o motor recusar pelo mesmo motivo. */
export interface RecusaEsperada {
  status: number;
  mensagem: string;
}
export const ehRecusa = (e: unknown): e is RecusaEsperada =>
  !!e && typeof e === "object" && "status" in e && "mensagem" in e;

/** Textos de memória que o JAR devolve quando o cálculo segue (perfil offline, memória ligada). */
export interface TextosMemoria {
  versaoTabelas: string;
  cbs: string | null;
  ibsUF: string | null;
  ibsMun: string | null;
  impostoSeletivo: string | null;
}
export interface CasoComEsperado extends Caso {
  /**
   * `null`: o JAR não devolve grupo de IBS/CBS (situação tributária sem grupo, como isenção).
   * `RecusaEsperada`: o JAR recusou a entrada. O sentinela de ajuste continua valendo para o que
   * o motor recusa como não implementado.
   */
  esperado: Esperado | null | typeof RECUSA_NAO_IMPLEMENTADO | RecusaEsperada;
  /** Preenchido quando o JAR responde 200. A situação sem grupo também traz texto. */
  memoria?: TextosMemoria;
}

const tributo = (t: ResultadoTributo): TributoSaida => ({
  aliquota: formatarAliquota(t.aliquota),
  pRedAliq: t.reducao ? formatarAliquota(t.reducao.percentualReducao) : null,
  pAliqEfet: t.reducao ? formatarAliquota(t.reducao.aliquotaEfetiva) : null,
  dif: t.diferimento && {
    pDif: formatarAliquota(t.diferimento.percentual),
    vDif: formatarMoeda(t.diferimento.valor),
  },
  valor: formatarMoeda(t.tributoDevido),
});

/** Serialização do motor no formato de saída do JAR, para comparar campo a campo. */
const compraGov = (t: TributoCompraGov): CompraGovSaida => ({
  aliquota: formatarAliquota(t.aliquota),
  valor: formatarMoeda(t.valor),
});

const regular = (t: TributoRegular): RegularSaida => ({
  pAliqEfet: formatarAliquota(t.aliquotaEfetiva),
  valor: formatarMoeda(t.valor),
});
const tribRegular = (r: TributacaoRegular) => ({
  cst: r.cst,
  cClassTrib: r.cClassTrib,
  cbs: regular(r.cbs),
  ibsEstadual: regular(r.ibsEstadual),
  ibsMunicipal: regular(r.ibsMunicipal),
});

const impostoSeletivo = (is: ResultadoImpostoSeletivo): ImpostoSeletivoSaida => ({
  cst: is.cst,
  cClassTrib: is.cClassTrib,
  vBC: formatarMoeda(is.baseCalculo),
  pIS: is.aliquotaAdValorem ? formatarAliquota(is.aliquotaAdValorem) : null,
  pISEspec: is.aliquotaAdRem ? formatarAliquota(is.aliquotaAdRem) : null,
  adRem: is.aliquotaAdRem ? formatarAliquota(is.aliquotaAdRem) : null,
  uTrib: is.unidade,
  qTrib: is.quantidade ? formatarQuantidade(is.quantidade) : null,
  vIS: is.valor ? formatarMoeda(is.valor) : null,
});

export const paraSaida = (
  r: ResultadoCbsIbs & { impostoSeletivo?: ResultadoImpostoSeletivo | null },
): Esperado => ({
  vBC: formatarMoeda(r.baseCalculo),
  vIBS: formatarMoeda(r.ibs),
  cbs: tributo(r.cbs),
  ibsEstadual: tributo(r.ibsEstadual),
  ibsMunicipal: tributo(r.ibsMunicipal),
  compraGov: r.compraGovernamental && {
    cbs: compraGov(r.compraGovernamental.cbs),
    ibsEstadual: compraGov(r.compraGovernamental.ibsEstadual),
    ibsMunicipal: compraGov(r.compraGovernamental.ibsMunicipal),
  },
  tribRegular: r.tributacaoRegular && tribRegular(r.tributacaoRegular),
  impostoSeletivo: r.impostoSeletivo ? impostoSeletivo(r.impostoSeletivo) : null,
});
