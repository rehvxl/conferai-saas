import {
  arredondarAliquotaPublicada,
  arredondarValorFiscal,
  dividirPorCem,
  type Valor,
  ZERO,
} from "./decimal.ts";
import type { Data } from "./tabelas.ts";

/** Tipo de ente governamental comprador (`TipoEnteGovernamental` do JAR, códigos 1 a 6). */
export type EnteGovernamental =
  | "UNIAO"
  | "ESTADO"
  | "DISTRITO_FEDERAL"
  | "MUNICIPIO"
  | "CONSORCIO_PUBLICO"
  | "COMITE_GESTOR_IBS";

/** Para o IBS e a CBS, o Distrito Federal vale como Estado; consórcio e Comitê Gestor valem como Município. */
const EQUIVALENTE = {
  UNIAO: "UNIAO",
  ESTADO: "ESTADO",
  DISTRITO_FEDERAL: "ESTADO",
  MUNICIPIO: "MUNICIPIO",
  CONSORCIO_PUBLICO: "MUNICIPIO",
  COMITE_GESTOR_IBS: "MUNICIPIO",
} as const;

/** Alíquota (pontos percentuais) e valor de um tributo na compra governamental. */
export interface TributoCompraGov {
  aliquota: Valor;
  valor: Valor;
}
export interface CompraGovernamental {
  cbs: TributoCompraGov;
  ibsEstadual: TributoCompraGov;
  ibsMunicipal: TributoCompraGov;
}

const parte = (aliquota: Valor, vBC: Valor): TributoCompraGov => ({
  aliquota,
  valor: arredondarValorFiscal(vBC.mul(dividirPorCem(aliquota))),
});

/**
 * Redistribuição entre os entes (art. 473 da LC 214/2025), como `getValoresEfetivos` do JAR: devolve
 * o que vai ao grupo principal de cada tributo. Antes de 2027 cada ente fica com o seu.
 * Quem cede (CBS) tem a alíquota arredondada a 4 casas; quem recebe fecha pela diferença; o valor é
 * `arred2(vBC × alíquota publicada ÷ 100)`.
 */
export function valoresEfetivos(
  ente: EnteGovernamental,
  data: Data,
  pTransferenciaCbs: Valor,
  detalhe: CompraGovernamental,
  vBC: Valor,
): CompraGovernamental {
  if (data < "2027-01-01") return detalhe;
  const soma = detalhe.cbs.aliquota
    .plus(detalhe.ibsEstadual.aliquota)
    .plus(detalhe.ibsMunicipal.aliquota);
  const com = (cbs: Valor, uf: Valor, mun: Valor): CompraGovernamental => ({
    cbs: parte(cbs, vBC),
    ibsEstadual: parte(uf, vBC),
    ibsMunicipal: parte(mun, vBC),
  });
  const equivalente = EQUIVALENTE[ente];
  if (equivalente === "UNIAO") return com(soma, ZERO, ZERO);
  const cbs = arredondarAliquotaPublicada(
    detalhe.cbs.aliquota.minus(detalhe.cbs.aliquota.mul(dividirPorCem(pTransferenciaCbs))),
  );
  const recebedor = soma.minus(cbs);
  return equivalente === "ESTADO" ? com(cbs, recebedor, ZERO) : com(cbs, ZERO, recebedor);
}
