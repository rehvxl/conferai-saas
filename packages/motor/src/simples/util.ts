import type { Data } from "../tabelas.ts";

export type Txt = string | null | undefined;

export const informado = (v: Txt): v is string => v !== null && v !== undefined && v.trim() !== "";

/** `Integer.valueOf(valor.trim())` do JAR: `null` quando em branco, fora do formato ou fora do `int`. */
export function inteiro(v: Txt): number | null {
  if (!informado(v)) return null;
  const t = v.trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= -2_147_483_648 && n <= 2_147_483_647 ? n : null;
}

/** `LocalDate.parse(valor.trim())` (ISO, estrito): `null` quando não é uma data civil `AAAA-MM-DD` real. */
export function dataIso(v: string): Data | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
  return dias !== undefined && dia >= 1 && dia <= dias ? v.trim() : null;
}

/** `BigDecimal.toPlainString()` de um texto já validado: tira os zeros à esquerda e mantém as casas digitadas. */
export function textoIntegral(t: string): string {
  const [inteira = "0", fracao] = t.trim().split(".");
  const sem = inteira.replace(/^0+(?=\d)/, "");
  return fracao === undefined ? sem : `${sem}.${fracao}`;
}

/** Itens vigentes na data, na ordem do `ORDER BY ... inicioVigencia DESC` do JAR. */
export const maisRecentePrimeiro = <T extends { inicioVigencia: Data }>(l: T[]): T[] =>
  [...l].sort((a, b) =>
    a.inicioVigencia < b.inicioVigencia ? 1 : a.inicioVigencia > b.inicioVigencia ? -1 : 0,
  );
