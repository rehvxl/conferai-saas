import {
  type EntradaCbsIbs,
  formatarAliquota,
  formatarMoeda,
  type ResultadoCbsIbs,
  type ResultadoTributo,
} from "../src/index.ts";

/** Resultado de um item do jeito que o JAR serializa (strings já arredondadas na saída). */
export interface Esperado {
  vBC: string;
  vIBS: string;
  cbs: TributoSaida;
  ibsEstadual: TributoSaida;
  ibsMunicipal: TributoSaida;
}
export interface TributoSaida {
  aliquota: string;
  pRedAliq: string | null;
  pAliqEfet: string | null;
  valor: string;
}

/** Entrada do motor mais a nomenclatura, que só o JAR exige para validar o vínculo com a classificação. */
export type EntradaCaso = EntradaCbsIbs & { ncm?: string; nbs?: string };
export interface Caso {
  id: string;
  entrada: EntradaCaso;
}
export interface CasoComEsperado extends Caso {
  esperado: Esperado;
}

const tributo = (t: ResultadoTributo): TributoSaida => ({
  aliquota: formatarAliquota(t.aliquota),
  pRedAliq: t.reducao ? formatarAliquota(t.reducao.percentualReducao) : null,
  pAliqEfet: t.reducao ? formatarAliquota(t.reducao.aliquotaEfetiva) : null,
  valor: formatarMoeda(t.tributoDevido),
});

/** Serialização do motor no formato de saída do JAR, para comparar campo a campo. */
export const paraSaida = (r: ResultadoCbsIbs): Esperado => ({
  vBC: formatarMoeda(r.baseCalculo),
  vIBS: formatarMoeda(r.ibs),
  cbs: tributo(r.cbs),
  ibsEstadual: tributo(r.ibsEstadual),
  ibsMunicipal: tributo(r.ibsMunicipal),
});
