import {
  arredondarAliquotaCasas,
  arredondarValorFiscal,
  decimal,
  dividirPorCem,
  formatarAliquota,
  formatarMoeda,
  UM,
  type Valor,
  ZERO,
} from "../decimal.ts";
import {
  type Aliq,
  type AliquotasItem,
  type AtividadeItem,
  type Contexto,
  type MotivoEstado,
  moedaBr,
  type ParValor,
  percentualBr,
} from "./interno.ts";
import type { TipoReceitaBruta } from "./tabelas.ts";

import type { EstadoItem, ObjetoSimples, TotalSimples, TributosSimples } from "./tipos.ts";

export function motivoNaoCalculo(
  atividade: AtividadeItem,
  aliquotas: AliquotasItem,
  ctx: Contexto,
): MotivoEstado | null {
  if (atividade.cAtivSN === null) {
    return {
      codigo: "CATIVSN_AUSENTE",
      descricao:
        "O código de atividade do Simples Nacional (cAtivSN) não foi informado; sem ele o IBS e a CBS do item não são calculados (NT 2026.005, §5.3.3).",
    };
  }
  if (atividade.atividade === null) {
    return {
      codigo: "CATIVSN_DESCONHECIDO",
      descricao: `O código de atividade '${atividade.cAtivSN}' não existe ou não está vigente na data do fato gerador; o IBS e a CBS do item não são calculados.`,
    };
  }
  if (!atividade.admissivel) {
    return {
      codigo: "CATIVSN_INADMISSIVEL_NO_DOCUMENTO",
      descricao: `A atividade '${atividade.cAtivSN}' não é admitida no tipo de documento ${ctx.siglaDfe ?? "informado"} (tpDoc ${ctx.tpDoc}); o IBS e a CBS do item não são calculados.`,
    };
  }
  if (aliquotas.naoCalcular) {
    return {
      codigo: "ANEXO_SEM_ALIQUOTA_CBS",
      descricao: `A Tabela de Alíquotas Efetivas do Simples Nacional não traz a alíquota de CBS do Anexo ${aliquotas.resolucao?.anexoAplicado ?? "aplicado"} para o contribuinte no período; o IBS e a CBS do item não são calculados.`,
    };
  }
  return null;
}

export function calcularItem(
  ctx: Contexto,
  tipoReceita: TipoReceitaBruta,
  motivoItem: MotivoEstado | null,
  baseCalculo: Valor,
  valorIs: Valor | null,
  pIBSSN: Aliq | null,
  pCBSSN: Aliq | null,
): { estadoItem: EstadoItem; motivoEstado?: MotivoEstado; tribCalc: TributosSimples } {
  const regime = ctx.regime;
  const compoeIs = tipoReceita.impostoSeletivoCompoeReceita;
  const vRBSNitem = tipoReceita.compoeReceita
    ? arredondarValorFiscal(compoeIs && valorIs ? baseCalculo.plus(valorIs) : baseCalculo)
    : ZERO;

  // O regime que não calcula tributos tem precedência sobre o motivo do item.
  const motivo: MotivoEstado | null = !regime.calculaTributos
    ? {
        codigo: "REGIME_SOMENTE_RECEITA",
        descricao:
          "O optante apura o IBS e a CBS pelo regime regular, fora do Simples Nacional; o item leva ao Simples apenas a receita bruta.",
      }
    : motivoItem;
  if (motivo) {
    return {
      estadoItem: "NAO_CALCULADO",
      motivoEstado: motivo,
      tribCalc: {
        vRBSNitem: formatarMoeda(vRBSNitem),
        tpRBSN: tipoReceita.codigo,
        tpRBSNDescricao: tipoReceita.descricao,
      },
    };
  }

  // Compra governamental (arts. 372 e 473 da LC 214/2025) e arredondamento do leiaute (NFS-e: 2 casas).
  const deslocadas = deslocarCbsIbs(
    { pIBSSN: pIBSSN?.valor ?? null, pCBSSN: pCBSSN?.valor ?? null },
    ctx.tpEnteGov,
    ctx.fatorTransicao,
  );
  const casas = ctx.casasAliquota;
  const aliquotas: ParValor =
    casas === null
      ? deslocadas
      : {
          pIBSSN: deslocadas.pIBSSN ? arredondarAliquotaCasas(deslocadas.pIBSSN, casas) : null,
          pCBSSN: deslocadas.pCBSSN ? arredondarAliquotaCasas(deslocadas.pCBSSN, casas) : null,
        };

  const fator = decimal(tipoReceita.fatorReceita);
  const vBC = arredondarValorFiscal(vRBSNitem.mul(fator));
  const valorDe = (aliquota: Valor | null): Valor =>
    aliquota === null || fator.isZero()
      ? ZERO
      : arredondarValorFiscal(vRBSNitem.mul(fator).mul(dividirPorCem(aliquota)));
  const valorIbs = valorDe(aliquotas.pIBSSN);
  const valorCbs = valorDe(aliquotas.pCBSSN);

  const repartir = (valor: Valor): { devido: Valor; pendente: Valor } => {
    const destino = tipoReceita.pendenteSuspenso
      ? regime.destinoPendenteSuspenso
      : regime.destinoDevido;
    if (destino === "DEVIDO") return { devido: valor, pendente: ZERO };
    if (destino === "PENDENTE_SUSPENSO") return { devido: ZERO, pendente: valor };
    return { devido: ZERO, pendente: ZERO };
  };
  const geraIbs = regime.geraIbs;
  const ibs = geraIbs ? repartir(valorIbs) : null;
  const cbs = repartir(valorCbs);
  const totalItem = [ibs?.devido, cbs.devido, valorIs].reduce<Valor>(
    (s, v) => (v ? s.plus(v) : s),
    ZERO,
  );

  const memoria = (aliquota: Valor | null, v: { devido: Valor; pendente: Valor }): string =>
    `Receita bruta do Simples Nacional de R$ ${moedaBr(vRBSNitem)} (${tipoReceita.descricao}). A base de cálculo utilizada é de R$ ${moedaBr(vBC)}, com alíquota efetiva de ${percentualBr(aliquota)}%. Valor devido de R$ ${moedaBr(v.devido)} e pendente/suspenso de R$ ${moedaBr(v.pendente)}.`;

  const trib: TributosSimples = {
    vRBSNitem: formatarMoeda(vRBSNitem),
    tpRBSN: tipoReceita.codigo,
    tpRBSNDescricao: tipoReceita.descricao,
    vBC: formatarMoeda(vBC),
  };
  if (geraIbs && aliquotas.pIBSSN) trib.pIBSSN = formatarAliquota(aliquotas.pIBSSN);
  if (ibs) {
    trib.vIBSSN = formatarMoeda(ibs.devido);
    trib.vIBSPendSusp = formatarMoeda(ibs.pendente);
  }
  if (aliquotas.pCBSSN) trib.pCBSSN = formatarAliquota(aliquotas.pCBSSN);
  trib.vCBSSN = formatarMoeda(cbs.devido);
  trib.vCBSPendSusp = formatarMoeda(cbs.pendente);
  if (valorIs) trib.IS = { valor: formatarMoeda(valorIs) };
  trib.totalItem = formatarMoeda(totalItem);
  trib.memoriaCalculo = ibs
    ? { cbs: memoria(aliquotas.pCBSSN, cbs), ibs: memoria(aliquotas.pIBSSN, ibs) }
    : { cbs: memoria(aliquotas.pCBSSN, cbs) };
  return { estadoItem: "CALCULADO", tribCalc: trib };
}

/** Deslocamento CBS↔IBS na compra governamental (NT 2026.005, §5.3.3). O redutor de compra governamental não se aplica. */
export function deslocarCbsIbs(
  par: ParValor,
  tpEnteGov: number | null,
  fator: Valor | null,
): ParValor {
  if (tpEnteGov === null || (par.pIBSSN === null && par.pCBSSN === null)) return par;
  const pIbs = par.pIBSSN ?? ZERO;
  const pCbs = par.pCBSSN ?? ZERO;
  if (tpEnteGov === 1) return { pIBSSN: ZERO, pCBSSN: pCbs.plus(pIbs) };
  if (fator === null)
    throw new Error(
      `Fator de transição de compra governamental não resolvido para tpEnteGov ${tpEnteGov}`,
    );
  return { pIBSSN: pIbs.plus(fator.mul(pCbs)), pCBSSN: UM.minus(fator).mul(pCbs) };
}

export function totalizar(objetos: ObjetoSimples[]): TotalSimples | null {
  const comTrib = objetos.flatMap((o) => (o.tribCalc ? [o.tribCalc] : []));
  if (comTrib.length === 0) return null;
  const somar = (campo: (t: TributosSimples) => string | undefined): Valor | null => {
    const valores = comTrib.map(campo).filter((v): v is string => v !== undefined);
    return valores.length === 0 ? null : valores.reduce<Valor>((s, v) => s.plus(decimal(v)), ZERO);
  };
  const ibs = somar((t) => t.vIBSSN);
  const cbs = somar((t) => t.vCBSSN);
  const is = somar((t) => t.IS?.valor);
  const saida = (v: Valor | null): string | undefined =>
    v === null ? undefined : formatarMoeda(v);
  const total: TotalSimples = {};
  const poe = <K extends keyof TotalSimples>(k: K, v: Valor | null): void => {
    const s = saida(v);
    if (s !== undefined) total[k] = s;
  };
  poe(
    "vRBSNtot",
    somar((t) => t.vRBSNitem),
  );
  poe(
    "vBC",
    somar((t) => t.vBC),
  );
  poe("vIBSSNtot", ibs);
  poe(
    "vIBSSNtotPendSusp",
    somar((t) => t.vIBSPendSusp),
  );
  poe("vCBSSNtot", cbs);
  poe(
    "vCBSSNtotPendSusp",
    somar((t) => t.vCBSPendSusp),
  );
  poe("totalIs", is);
  if (ibs || cbs || is)
    poe(
      "totalTributos",
      [ibs, cbs, is].reduce<Valor>((s, v) => (v ? s.plus(v) : s), ZERO),
    );
  return total;
}
