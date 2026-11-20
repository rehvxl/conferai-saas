import {
  type CompraGovernamental,
  type EnteGovernamental,
  valoresEfetivos,
} from "./compraGovernamental.ts";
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
  /** Ente governamental comprador (`gCompraGov.tpEnteGov` do JAR); sem ele não há compra governamental. */
  enteGovernamental?: EnteGovernamental;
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
  /** O que cada tributo seria sem a redistribuição entre os entes (`gTribCompraGov`); `null` sem ente. */
  compraGovernamental: CompraGovernamental | null;
}

const TIPOS_ALIQUOTA_SUPORTADOS = [
  "Padrão",
  "Uniforme nacional (referência)",
  "Uniforme setorial",
  "Fixa",
  "Sem alíquota",
];

/**
 * Núcleo do cálculo de CBS e IBS de um item, como `CalculoCbsIbsService.calcularCbsIbs` e a
 * consolidação da compra governamental de `CalculoTributoService` no JAR: alíquota por tipo (padrão,
 * uniforme nacional ou setorial, fixa, sem alíquota), alíquota efetiva, base, valor calculado e devido,
 * grupo de redução e compra governamental. Fica de fora (lança `CalculoForaDoEscopo`, nunca valor
 * aproximado): ajuste, monofasia, diferimento, tributação regular (suspensão) e alíquotas combinadas.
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
  const compraGovernamental = entrada.enteGovernamental
    ? redistribuir(entrada.enteGovernamental, entrada.data, tabelas, cbs, ibsEstadual, ibsMunicipal)
    : null;
  return {
    baseCalculo: cbs.baseCalculo,
    cbs: cbs.resultado,
    ibsEstadual: ibsEstadual.resultado,
    ibsMunicipal: ibsMunicipal.resultado,
    // Soma dos valores já publicados (2 casas), não do exato.
    ibs: ibsEstadual.resultado.tributoDevido.plus(ibsMunicipal.resultado.tributoDevido),
    compraGovernamental,
  };
}

type Calculado = NonNullable<ReturnType<typeof calcularTributo>>;

/**
 * Compra governamental (`trataImpactoCompraGov` do JAR): a alíquota efetiva e o valor devido de cada
 * tributo passam a ser os redistribuídos entre os entes, e o grupo de redução nasce, se faltava.
 * Altera os resultados recebidos; devolve o detalhe de antes da redistribuição.
 */
function redistribuir(
  ente: EnteGovernamental,
  data: Data,
  tabelas: TabelasCbsIbs,
  cbs: Calculado,
  ibsEstadual: Calculado,
  ibsMunicipal: Calculado,
): CompraGovernamental {
  const detalhe = (c: Calculado) => {
    if (c.aliquotaEfetiva === null)
      throw new CalculoForaDoEscopo("compra governamental sem alíquota efetiva");
    return { aliquota: multiplicarPorCem(c.aliquotaEfetiva), valor: c.resultado.tributoDevido };
  };
  const antes = {
    cbs: detalhe(cbs),
    ibsEstadual: detalhe(ibsEstadual),
    ibsMunicipal: detalhe(ibsMunicipal),
  };
  const transferencia = tabelas.transferenciasCbs.find((t) => vigenteEm(t, data));
  if (!transferencia)
    throw new RegistroNaoEncontrado(`percentual de transferência da CBS em ${data}`);
  const depois = valoresEfetivos(ente, data, decimal(transferencia.valor), antes, cbs.baseCalculo);
  for (const [c, efetivo] of [
    [cbs, depois.cbs],
    [ibsEstadual, depois.ibsEstadual],
    [ibsMunicipal, depois.ibsMunicipal],
  ] as const) {
    c.resultado.reducao = {
      percentualReducao: c.resultado.reducao?.percentualReducao ?? ZERO,
      aliquotaEfetiva: efetivo.aliquota,
    };
    c.resultado.tributoDevido = efetivo.valor;
  }
  return antes;
}

function calcularTributo(
  tributo: Tributo,
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
): {
  baseCalculo: Valor;
  resultado: ResultadoTributo;
  /** Fração publicada (4 casas em pontos percentuais); nula se o tratamento não tem alíquota efetiva. */
  aliquotaEfetiva: Valor | null;
} | null {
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
  let aliquotaDivididaPorCem = true;
  if (nominal !== undefined) {
    aliquotaTabela = dividirPorCem(decimal(nominal));
  } else if (classificacao.tipoAliquota === "Sem alíquota") {
    aliquotaTabela = ZERO;
    aliquotaDivididaPorCem = false;
  } else if (["Fixa", "Uniforme setorial"].includes(classificacao.tipoAliquota)) {
    // Por classificação; a busca por NBS do JAR (que vem antes) não existe: a tabela vem vazia e a
    // extração do oráculo falha se isso mudar.
    aliquotaTabela = dividirPorCem(
      decimal(buscarAliquotaAdValorem(tabelas, classificacao.id, idTributo, data)),
    );
  } else {
    // Padrão e Uniforme nacional: a Alíquota padrão (por UF/município) vem vazia nas tabelas oficiais,
    // e o JAR cai na de referência. A extração do oráculo falha se isso mudar.
    aliquotaTabela = dividirPorCem(decimal(buscarAliquotaReferencia(tabelas, idTributo, data)));
  }
  const nominalAplicada = nominal !== undefined;

  const redutorCompraGov = entrada.enteGovernamental
    ? decimal(buscarRedutorCompraGov(tabelas, data))
    : ZERO;
  const variaveis: Record<string, Valor> = {
    quantidade: decimal(entrada.quantidade ?? "1"),
    percentualReducao: percentualReducao ?? ZERO,
    pRedutorCompraGov: redutorCompraGov,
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
    aliquotaEfetiva,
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

function buscarAliquotaAdValorem(
  t: TabelasCbsIbs,
  classificacaoId: number,
  tributoId: number,
  data: Data,
): string {
  const a = t.aliquotasAdValorem.find(
    (r) => r.classificacaoId === classificacaoId && r.tributoId === tributoId && vigenteEm(r, data),
  );
  if (a?.valor == null)
    throw new RegistroNaoEncontrado(
      `alíquota fixa/setorial da classificação ${classificacaoId} (tributo ${tributoId}) em ${data}`,
    );
  return a.valor;
}

function buscarRedutorCompraGov(t: TabelasCbsIbs, data: Data): string {
  const r = t.redutoresCompraGov.find((x) => vigenteEm(x, data));
  if (!r) throw new RegistroNaoEncontrado(`redutor de compra governamental em ${data}`);
  return r.valor;
}

function buscarAliquotaReferencia(t: TabelasCbsIbs, tributoId: number, data: Data): string {
  const a = t.aliquotasReferencia.find((r) => r.tributoId === tributoId && vigenteEm(r, data));
  if (!a)
    throw new RegistroNaoEncontrado(`alíquota de referência do tributo ${tributoId} em ${data}`);
  return a.valor;
}
