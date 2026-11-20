import Decimal from "decimal.js";

/** Casas decimais dos cálculos intermediários, igual a `ArredondamentoUtils.PRECISAO_INTERNA` do JAR. */
export const PRECISAO_INTERNA = 8;

// Precisão 34 + HALF_EVEN equivale ao `MathContext.DECIMAL128` que o JEXL do JAR usa em cada operação.
const D = Decimal.clone({
  precision: 34,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -1_000_000,
  toExpPos: 1_000_000,
});
export type Valor = InstanceType<typeof D>;

export const decimal = (v: string | number | Valor): Valor => new D(v);
export const ZERO = decimal(0);
export const UM = decimal(1);
export const CEM = decimal(100);

export const arredondarInterno = (v: Valor): Valor =>
  v.toDecimalPlaces(PRECISAO_INTERNA, Decimal.ROUND_HALF_EVEN);

export const dividirPorCem = (v: Valor): Valor =>
  v.div(CEM).toDecimalPlaces(PRECISAO_INTERNA, Decimal.ROUND_HALF_EVEN);

export const multiplicarPorCem = (v: Valor): Valor => v.mul(CEM);

/** Valor monetário na saída: 2 casas, HALF_EVEN (`formatarMoeda` do JAR). */
export const formatarMoeda = (v: Valor): string => v.toFixed(2, Decimal.ROUND_HALF_EVEN);

/** Alíquota e percentual na saída: 4 casas HALF_EVEN, sem zeros à direita, mínimo de 2 (`formatarAliquota` do JAR). */
export function formatarAliquota(v: Valor): string {
  const arredondado = v.toDecimalPlaces(4, Decimal.ROUND_HALF_EVEN);
  return arredondado.toFixed(Math.max(2, arredondado.decimalPlaces()));
}
