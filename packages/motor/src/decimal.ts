import Decimal from "decimal.js";

// Soma, subtração e multiplicação são exatas, como o `BigDecimal` do JAR: 1000 dígitos folgam para
// qualquer cadeia das expressões das tabelas (as entradas têm poucas casas). Só a divisão tem limite.
const D = Decimal.clone({
  precision: 1000,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -1_000_000,
  toExpPos: 1_000_000,
});
// Divisão: 34 dígitos significativos em HALF_EVEN, o `CONTEXTO_DIVISAO` (`MathContext`) do JAR.
const D34 = Decimal.clone({ precision: 34, rounding: Decimal.ROUND_HALF_EVEN });
export type Valor = InstanceType<typeof D>;

export const decimal = (v: string | number | Valor): Valor => new D(v);
export const ZERO = decimal(0);
export const UM = decimal(1);
export const CEM = decimal(100);

export const dividir = (a: Valor, b: Valor): Valor => decimal(new D34(a).div(new D34(b)));

/** Percentual para fração, exato (`percentualParaFracao` do JAR). */
export const dividirPorCem = (v: Valor): Valor => v.mul(decimal("0.01"));

/** Fração para percentual, exato (`fracaoParaPercentual` do JAR). */
export const multiplicarPorCem = (v: Valor): Valor => v.mul(CEM);

/** Valor fiscal publicado: 2 casas, HALF_EVEN (`arredondarValorFiscal` do JAR). */
export const arredondarValorFiscal = (v: Valor): Valor =>
  v.toDecimalPlaces(2, Decimal.ROUND_HALF_EVEN);

/** Alíquota arredondada às casas que o leiaute do documento fixa (NFS-e: 2), HALF_EVEN (`arredondarAliquota` do JAR). */
export const arredondarAliquotaCasas = (v: Valor, casas: number): Valor =>
  v.toDecimalPlaces(casas, Decimal.ROUND_HALF_EVEN);

/** Alíquota ou percentual publicado, em pontos percentuais: 4 casas, HALF_EVEN (`arredondarAliquotaPublicada`). */
export const arredondarAliquotaPublicada = (v: Valor): Valor =>
  v.toDecimalPlaces(4, Decimal.ROUND_HALF_EVEN);

/** Alíquota em fração publicada com 4 casas em pontos percentuais, devolvida como fração (`publicarAliquota`). */
export const publicarAliquota = (fracao: Valor): Valor =>
  dividirPorCem(arredondarAliquotaPublicada(multiplicarPorCem(fracao)));

/** Valor monetário na saída: 2 casas, HALF_EVEN (`formatarMoeda` do JAR). */
export const formatarMoeda = (v: Valor): string => v.toFixed(2, Decimal.ROUND_HALF_EVEN);

/** Alíquota e percentual na saída: 4 casas HALF_EVEN, sem zeros à direita, mínimo de 2 (`formatarAliquota` do JAR). */
export function formatarAliquota(v: Valor): string {
  const arredondado = arredondarAliquotaPublicada(v);
  return arredondado.toFixed(Math.max(2, arredondado.decimalPlaces()));
}

/** Quantidade na saída: inteiro quando o valor é inteiro; senão 4 casas HALF_EVEN (`formatarQuantidade` do JAR). */
export function formatarQuantidade(v: Valor): string {
  return v.isInteger() ? v.toFixed(0) : v.toFixed(4, Decimal.ROUND_HALF_EVEN);
}
