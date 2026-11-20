import {
  arredondarValorFiscal,
  decimal,
  dividirPorCem,
  multiplicarPorCem,
  publicarAliquota,
  type Valor,
  ZERO,
} from "./decimal.ts";
import { CalculoForaDoEscopo, RegistroNaoEncontrado } from "./erros.ts";
import { avaliar } from "./expressao.ts";
import { type Data, type TabelasCbsIbs, TRIBUTO_ID, type Tributo, vigenteEm } from "./tabelas.ts";

export interface EntradaCbsIbs {
  cst: string;
  cClassTrib: string;
  /** Data do fato gerador. */
  data: Data;
  baseCalculo: string;
  quantidade?: string;
  /** Alíquotas nominais informadas, em percentual (ex.: "8.8"); obrigatórias a partir de 2027 no JAR. */
  aliquotasNominais?: { cbs: string; ibsEstadual: string; ibsMunicipal: string };
}

export interface ResultadoTributo {
  /** Em percentual (8,8 = 8,8%), como o JAR devolve. */
  aliquota: Valor;
  reducao: { percentualReducao: Valor; aliquotaEfetiva: Valor } | null;
  tributoDevido: Valor;
}

export interface ResultadoCbsIbs {
  baseCalculo: Valor;
  cbs: ResultadoTributo;
  ibsEstadual: ResultadoTributo;
  ibsMunicipal: ResultadoTributo;
  ibs: Valor;
}

const TIPOS_ALIQUOTA_SUPORTADOS = ["Padrão", "Uniforme nacional (referência)", "Sem alíquota"];

/**
 * Primeiro cálculo portado: CBS e IBS de um item com tratamento "simples", como em
 * `CalculoCbsIbsService.calcularCbsIbs` do JAR. Fora do escopo (ainda não portado): Imposto Seletivo,
 * compra governamental, monofasia, diferimento, ajuste, tributação regular (suspensão) e alíquotas
 * fixas/setoriais. Quem chamar com isso recebe `CalculoForaDoEscopo`, nunca um valor aproximado.
 * Devolve `null` quando a situação tributária não gera grupo de IBS/CBS (ex.: isenção).
 */
export function calcularCbsIbs(
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
): ResultadoCbsIbs | null {
  const cbs = calcularTributo("CBS", entrada, tabelas);
  const ibsEstadual = calcularTributo("IBS_ESTADUAL", entrada, tabelas);
  const ibsMunicipal = calcularTributo("IBS_MUNICIPAL", entrada, tabelas);
  if (!cbs || !ibsEstadual || !ibsMunicipal) return null;
  return {
    baseCalculo: cbs.baseCalculo,
    cbs: cbs.resultado,
    ibsEstadual: ibsEstadual.resultado,
    ibsMunicipal: ibsMunicipal.resultado,
    // Soma dos valores já publicados (2 casas), não do exato.
    ibs: ibsEstadual.resultado.tributoDevido.plus(ibsMunicipal.resultado.tributoDevido),
  };
}

function calcularTributo(
  tributo: Tributo,
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
): { baseCalculo: Valor; resultado: ResultadoTributo } | null {
  const { data } = entrada;
  const idTributo = TRIBUTO_ID[tributo];

  // O mesmo cClassTrib existe para o IBS/CBS e para o Imposto Seletivo: vale a classificação cuja
  // situação tributária está vinculada ao tributo (e vigente, como a consulta do JAR exige).
  const tributoVigente = tabelas.tributos.find((t) => t.id === idTributo && vigenteEm(t, data));
  const situacaoDoTributo = (s: TabelasCbsIbs["situacoes"][number]) =>
    tributoVigente !== undefined &&
    vigenteEm(s, data) &&
    tabelas.tributosSituacoes.some(
      (ts) => ts.situacaoId === s.id && ts.tributoId === idTributo && vigenteEm(ts, data),
    );

  const classificacao = tabelas.classificacoes.find(
    (c) =>
      c.codigo === entrada.cClassTrib &&
      vigenteEm(c, data) &&
      tabelas.situacoes.some((s) => s.id === c.situacaoId && situacaoDoTributo(s)),
  );
  if (!classificacao)
    throw new RegistroNaoEncontrado(`classificação ${entrada.cClassTrib} de ${tributo} em ${data}`);
  const vinculo = tabelas.tratamentosClassificacoes.find(
    (t) => t.classificacaoId === classificacao.id && vigenteEm(t, data),
  );
  if (!vinculo)
    throw new RegistroNaoEncontrado(`tratamento da classificação ${entrada.cClassTrib} em ${data}`);
  const tratamento = tabelas.tratamentos.find((t) => t.id === vinculo.tratamentoId);
  if (!tratamento) throw new RegistroNaoEncontrado(`tratamento ${vinculo.tratamentoId}`);

  const situacao = tabelas.situacoes.find((s) => s.codigo === entrada.cst && situacaoDoTributo(s));
  if (!situacao) throw new RegistroNaoEncontrado(`CST ${entrada.cst} para ${tributo} em ${data}`);

  if (tratamento.possuiAjuste) throw new CalculoForaDoEscopo("tratamento com ajuste");
  if (tratamento.possuiMonofasia) throw new CalculoForaDoEscopo("tratamento monofásico");
  if (tratamento.exigeGrupoDesoneracao)
    throw new CalculoForaDoEscopo("tributação regular (suspensão)");
  if (tratamento.expressaoPercentualDiferimento && tratamento.expressaoValorDiferimento) {
    throw new CalculoForaDoEscopo("diferimento");
  }
  if (
    classificacao.inGrupoMonofasiaPadrao ||
    classificacao.inGrupoMonofasiaReten ||
    classificacao.inGrupoMonofasiaRet ||
    classificacao.inGrupoMonofasiaDiferimento
  ) {
    throw new CalculoForaDoEscopo("grupo de monofasia");
  }
  if (!TIPOS_ALIQUOTA_SUPORTADOS.includes(classificacao.tipoAliquota)) {
    throw new CalculoForaDoEscopo(`alíquota do tipo "${classificacao.tipoAliquota}"`);
  }

  const percentualReducao = tratamento.possuiPercentualReducao
    ? dividirPorCem(decimal(buscarPercentualReducao(tabelas, classificacao.id, idTributo, data)))
    : null;

  const nominal = entrada.aliquotasNominais?.[nomeNominal[tributo]];
  let aliquotaTabela: Valor;
  let aliquotaDivididaPorCem = false;
  if (nominal !== undefined) {
    aliquotaTabela = dividirPorCem(decimal(nominal));
    aliquotaDivididaPorCem = true;
  } else if (classificacao.tipoAliquota === "Sem alíquota") {
    aliquotaTabela = ZERO;
  } else {
    // Padrão e Uniforme nacional: a Alíquota padrão (por UF/município) vem vazia nas tabelas oficiais,
    // e o JAR cai na de referência. A extração do oráculo falha se isso mudar.
    aliquotaTabela = dividirPorCem(decimal(buscarAliquotaReferencia(tabelas, idTributo, data)));
    aliquotaDivididaPorCem = true;
  }
  const nominalAplicada = nominal !== undefined;

  const variaveis: Record<string, Valor> = {
    quantidade: decimal(entrada.quantidade ?? "1"),
    percentualReducao: percentualReducao ?? ZERO,
    pRedutorCompraGov: ZERO,
    impostoSeletivoInformado: ZERO,
    impostoSeletivoCalculado: ZERO,
    baseCalculoInformada: decimal(entrada.baseCalculo),
  };

  // Uma alíquota nominal informada vale mais que uma expressão fixa ("0", "2.08/100").
  let aliquota: Valor | null = null;
  if (nominalAplicada && !/\baliquota\b/.test(tratamento.expressaoAliquota ?? "")) {
    aliquota = aliquotaTabela;
  } else if (tratamento.expressaoAliquota?.trim()) {
    aliquota = avaliar(tratamento.expressaoAliquota, { ...variaveis, aliquota: aliquotaTabela });
  }
  // Política numérica (ADR 0007): cada número publicado é arredondado uma vez e é ele que segue na conta.
  if (aliquota !== null && aliquotaDivididaPorCem) aliquota = publicarAliquota(aliquota);
  variaveis.aliquota = aliquota ?? ZERO;

  let aliquotaEfetiva: Valor | null = null;
  if (tratamento.expressaoAliquotaEfetiva?.trim()) {
    aliquotaEfetiva = avaliar(tratamento.expressaoAliquotaEfetiva, variaveis);
    if (aliquotaDivididaPorCem) aliquotaEfetiva = publicarAliquota(aliquotaEfetiva);
  }
  variaveis.aliquotaEfetiva = aliquotaEfetiva ?? ZERO;

  let baseCalculo = arredondarValorFiscal(avaliar(tratamento.expressaoBaseCalculo, variaveis));
  if (baseCalculo.isNegative()) baseCalculo = ZERO;
  variaveis.baseCalculo = baseCalculo;

  const tributoCalculado = arredondarValorFiscal(
    avaliar(tratamento.expressaoTributoCalculado, variaveis),
  );
  variaveis.tributoCalculado = tributoCalculado;
  const tributoDevido = tratamento.expressaoTributoDevido?.trim()
    ? arredondarValorFiscal(avaliar(tratamento.expressaoTributoDevido, variaveis))
    : null;

  if (!situacao.inGrupoIbsCbs) return null;
  if (tributoDevido === null)
    throw new CalculoForaDoEscopo("tratamento sem expressão de tributo devido");

  const emPercentual = (v: Valor) => (aliquotaDivididaPorCem ? multiplicarPorCem(v) : v);
  return {
    baseCalculo,
    resultado: {
      aliquota: aliquota === null ? ZERO : emPercentual(aliquota),
      reducao:
        situacao.inGrupoReducao && percentualReducao !== null && aliquotaEfetiva !== null
          ? {
              percentualReducao: multiplicarPorCem(percentualReducao),
              aliquotaEfetiva: emPercentual(aliquotaEfetiva),
            }
          : null,
      tributoDevido,
    },
  };
}

const nomeNominal = {
  CBS: "cbs",
  IBS_ESTADUAL: "ibsEstadual",
  IBS_MUNICIPAL: "ibsMunicipal",
} as const;

function buscarPercentualReducao(
  t: TabelasCbsIbs,
  classificacaoId: number,
  tributoId: number,
  data: Data,
): string {
  const p = t.percentuaisReducao.find(
    (r) => r.classificacaoId === classificacaoId && r.tributoId === tributoId && vigenteEm(r, data),
  );
  if (!p)
    throw new RegistroNaoEncontrado(
      `percentual de redução da classificação ${classificacaoId} em ${data}`,
    );
  return p.valor;
}

function buscarAliquotaReferencia(t: TabelasCbsIbs, tributoId: number, data: Data): string {
  const a = t.aliquotasReferencia.find((r) => r.tributoId === tributoId && vigenteEm(r, data));
  if (!a)
    throw new RegistroNaoEncontrado(`alíquota de referência do tributo ${tributoId} em ${data}`);
  return a.valor;
}
