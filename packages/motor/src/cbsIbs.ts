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
  UM,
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
  aliquotasNominais?: {
    cbs: string;
    ibsEstadual: string;
    ibsMunicipal: string;
    /** Ad valorem (percentual) e ad rem (por unidade) do Imposto Seletivo. Ausente em cada uma, vale a tabela. */
    impostoSeletivo?: { adValorem?: string; adRem?: string };
  };
  /** NCM do item, de 8 dígitos. Só o Imposto Seletivo usa, para achar a alíquota por produto. */
  ncm?: string;
  /** Ente governamental comprador (`gCompraGov.tpEnteGov` do JAR); sem ele não há compra governamental. */
  enteGovernamental?: EnteGovernamental;
  /**
   * Situação e classificação da tributação regular (`tributacaoRegular` do JAR): obrigatória quando o
   * cClassTrib é de suspensão (tratamento que exige grupo de desoneração), e é ela que calcula.
   */
  tributacaoRegular?: { cst: string; cClassTrib: string };
  /** Grupo do Imposto Seletivo. Sem ele, informado e calculado valem zero na base de CBS/IBS. */
  impostoSeletivo?: EntradaImpostoSeletivo;
}

/** Grupo de entrada do Imposto Seletivo (`impostoSeletivo` do item no JAR). */
export interface EntradaImpostoSeletivo {
  cst: string;
  cClassTrib: string;
  baseCalculo: string;
  quantidade?: string;
  unidade?: string;
  /** Ausente vale zero, como `getValorImpostoSeletivoInformado` do JAR. */
  impostoInformado?: string;
}

export interface ResultadoTributo {
  /** Em percentual (8,8 = 8,8%), como o JAR devolve. */
  aliquota: Valor;
  reducao: { percentualReducao: Valor; aliquotaEfetiva: Valor } | null;
  /** Diferimento (`gDif`): percentual em pontos percentuais (100 = tudo) e valor diferido. */
  diferimento: { percentual: Valor; valor: Valor } | null;
  tributoDevido: Valor;
}

/** Alíquota efetiva (pontos percentuais) e valor de um tributo na tributação regular da suspensão. */
export interface TributoRegular {
  aliquotaEfetiva: Valor;
  valor: Valor;
}
/** `gTribRegular`: o que seria devido sem a suspensão, pela classificação regular informada. */
export interface TributacaoRegular {
  cst: string;
  cClassTrib: string;
  cbs: TributoRegular;
  ibsEstadual: TributoRegular;
  ibsMunicipal: TributoRegular;
}

export interface ResultadoCbsIbs {
  baseCalculo: Valor;
  cbs: ResultadoTributo;
  ibsEstadual: ResultadoTributo;
  ibsMunicipal: ResultadoTributo;
  ibs: Valor;
  /** O que cada tributo seria sem a redistribuição entre os entes (`gTribCompraGov`); `null` sem ente. */
  compraGovernamental: CompraGovernamental | null;
  /** Só na suspensão; nela os valores devidos do grupo principal são zero. */
  tributacaoRegular: TributacaoRegular | null;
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
 * grupo de redução, compra governamental, diferimento e suspensão (tributação regular). A base usa o
 * Imposto Seletivo informado e o `vIS` já publicado (`impostoSeletivoCalculado`). Fica de fora (lança
 * `CalculoForaDoEscopo`, nunca valor aproximado): ajuste e monofasia, que o próprio JAR recusa como
 * não implementados, e o tipo "Alíquotas Combinadas" neste núcleo (o ramo do JAR está vazio; o cálculo
 * combinado é o do Imposto Seletivo). Devolve `null` quando a situação tributária não gera grupo de
 * IBS/CBS (ex.: isenção).
 */
export function calcularCbsIbs(
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
  /** vIS já publicado (2 casas). Quem calcula o item passa o valor; ausente vale zero. */
  impostoSeletivoCalculado: Valor = ZERO,
): ResultadoCbsIbs | null {
  const cbs = calcularTributo("CBS", entrada, tabelas, impostoSeletivoCalculado);
  const ibsEstadual = calcularTributo("IBS_ESTADUAL", entrada, tabelas, impostoSeletivoCalculado);
  const ibsMunicipal = calcularTributo("IBS_MUNICIPAL", entrada, tabelas, impostoSeletivoCalculado);
  if (!cbs || !ibsEstadual || !ibsMunicipal) return null;
  const compraGovernamental = entrada.enteGovernamental
    ? redistribuir(entrada.enteGovernamental, entrada.data, tabelas, cbs, ibsEstadual, ibsMunicipal)
    : null;
  // Suspensão: `gTribCompraGov` sai zerado (`zerarValores` do JAR), depois de já ter alimentado o regular.
  const zero = { aliquota: ZERO, valor: ZERO };
  const regular =
    entrada.tributacaoRegular && cbs.regular && ibsEstadual.regular && ibsMunicipal.regular
      ? {
          ...entrada.tributacaoRegular,
          cbs: cbs.regular,
          ibsEstadual: ibsEstadual.regular,
          ibsMunicipal: ibsMunicipal.regular,
        }
      : null;
  return {
    baseCalculo: cbs.baseCalculo,
    cbs: cbs.resultado,
    ibsEstadual: ibsEstadual.resultado,
    ibsMunicipal: ibsMunicipal.resultado,
    // Soma dos valores já publicados (2 casas), não do exato.
    ibs: ibsEstadual.resultado.tributoDevido.plus(ibsMunicipal.resultado.tributoDevido),
    compraGovernamental:
      regular && compraGovernamental
        ? { cbs: zero, ibsEstadual: zero, ibsMunicipal: zero }
        : compraGovernamental,
    tributacaoRegular: regular,
  };
}

type Calculado = NonNullable<ReturnType<typeof calcularTributo>>;

/**
 * Compra governamental (`trataImpactoCompraGov` do JAR): a alíquota efetiva e o valor devido de cada
 * tributo passam a ser os redistribuídos entre os entes, e o grupo de redução nasce, se faltava.
 * Na suspensão o grupo principal fica zerado e a redistribuição vai para a tributação regular; com
 * diferimento, o `vDif` e o devido saem da alíquota redistribuída.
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
    return { aliquota: multiplicarPorCem(c.aliquotaEfetiva), valor: c.devidoAntesDaCompraGov };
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
    const r = c.resultado;
    if (c.regular) {
      r.reducao = { percentualReducao: ZERO, aliquotaEfetiva: ZERO };
      r.tributoDevido = ZERO;
      c.regular = { aliquotaEfetiva: efetivo.aliquota, valor: efetivo.valor };
      continue;
    }
    r.reducao = {
      percentualReducao: r.reducao?.percentualReducao ?? ZERO,
      aliquotaEfetiva: efetivo.aliquota,
    };
    if (!r.diferimento) {
      r.tributoDevido = efetivo.valor;
      continue;
    }
    // O bruto sai da alíquota efetiva, não do valor do detalhe: antes de 2027 este já vem com o diferimento.
    const bruto = arredondarValorFiscal(cbs.baseCalculo.mul(dividirPorCem(efetivo.aliquota)));
    const vDif = arredondarValorFiscal(
      cbs.baseCalculo
        .mul(dividirPorCem(efetivo.aliquota))
        .mul(dividirPorCem(r.diferimento.percentual)),
    );
    r.diferimento.valor = vDif;
    const devido = bruto.minus(vDif);
    r.tributoDevido = devido.isNegative() ? ZERO : devido;
  }
  return antes;
}

/**
 * O mesmo cClassTrib e o mesmo CST existem para o IBS/CBS e para o Imposto Seletivo: vale a situação
 * tributária vinculada ao tributo (e vigente, como a consulta do JAR exige).
 */
function situacaoDoTributo(tabelas: TabelasCbsIbs, tributo: Tributo, data: Data) {
  const idTributo = TRIBUTO_ID[tributo];
  const vigente = tabelas.tributos.some((t) => t.id === idTributo && vigenteEm(t, data));
  return (s: TabelasCbsIbs["situacoes"][number]) =>
    vigente &&
    vigenteEm(s, data) &&
    tabelas.tributosSituacoes.some(
      (ts) => ts.situacaoId === s.id && ts.tributoId === idTributo && vigenteEm(ts, data),
    );
}

/** Classificação vigente do cClassTrib para o tributo, com o tratamento e a situação a que se vincula. */
function buscarClassificacao(codigo: string, tributo: Tributo, data: Data, tabelas: TabelasCbsIbs) {
  const daSituacao = situacaoDoTributo(tabelas, tributo, data);
  const classificacao = tabelas.classificacoes.find(
    (c) =>
      c.codigo === codigo &&
      vigenteEm(c, data) &&
      tabelas.situacoes.some((s) => s.id === c.situacaoId && daSituacao(s)),
  );
  if (!classificacao)
    throw new RegistroNaoEncontrado(`classificação ${codigo} de ${tributo} em ${data}`);
  const vinculo = tabelas.tratamentosClassificacoes.find(
    (t) => t.classificacaoId === classificacao.id && vigenteEm(t, data),
  );
  if (!vinculo) throw new RegistroNaoEncontrado(`tratamento da classificação ${codigo} em ${data}`);
  const tratamento = tabelas.tratamentos.find((t) => t.id === vinculo.tratamentoId);
  if (!tratamento) throw new RegistroNaoEncontrado(`tratamento ${vinculo.tratamentoId}`);
  return { classificacao, tratamento };
}

function calcularTributo(
  tributo: Tributo,
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
  impostoSeletivoCalculado: Valor,
): {
  baseCalculo: Valor;
  resultado: ResultadoTributo;
  /** Fração publicada (4 casas em pontos percentuais); nula se o tratamento não tem alíquota efetiva. */
  aliquotaEfetiva: Valor | null;
  /** O devido do tratamento (já com o diferimento), antes da suspensão e da redistribuição entre entes. */
  devidoAntesDaCompraGov: Valor;
  /** Tributação regular, só na suspensão. */
  regular: TributoRegular | null;
} | null {
  const { data } = entrada;
  const idTributo = TRIBUTO_ID[tributo];

  const principal = buscarClassificacao(entrada.cClassTrib, tributo, data, tabelas);
  // Suspensão: o cClassTrib só diz que há suspensão; quem calcula é a classificação regular informada.
  const suspensao = principal.tratamento.exigeGrupoDesoneracao;
  let usada = principal;
  if (suspensao) {
    if (!entrada.tributacaoRegular)
      throw new CalculoForaDoEscopo("validação da operação (#8): tributação regular não informada");
    usada = buscarClassificacao(entrada.tributacaoRegular.cClassTrib, tributo, data, tabelas);
    if (usada.tratamento.incompativelComSuspensao || usada.tratamento.exigeGrupoDesoneracao)
      throw new CalculoForaDoEscopo(
        "validação da operação (#8): classificação incompatível com suspensão",
      );
  }
  const { classificacao, tratamento } = usada;

  const situacao = tabelas.situacoes.find(
    (s) => s.codigo === entrada.cst && situacaoDoTributo(tabelas, tributo, data)(s),
  );
  if (!situacao) throw new RegistroNaoEncontrado(`CST ${entrada.cst} para ${tributo} em ${data}`);

  // O JAR 1.7.2 recusa todo tratamento com ajuste ("ainda não possui tratamento tributário implementado"),
  // e os de monofasia (620001–620007) e transferência de crédito (800xxx) têm ajuste: não há o que portar.
  if (tratamento.possuiAjuste)
    throw new CalculoForaDoEscopo("tratamento com ajuste (o JAR também recusa)");
  if (tratamento.possuiMonofasia)
    throw new CalculoForaDoEscopo("tratamento monofásico (o JAR também recusa)");
  if (
    classificacao.inGrupoMonofasiaPadrao ||
    classificacao.inGrupoMonofasiaReten ||
    classificacao.inGrupoMonofasiaRet ||
    classificacao.inGrupoMonofasiaDiferimento
  ) {
    throw new CalculoForaDoEscopo("grupo de monofasia (o JAR também recusa)");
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
    impostoSeletivoInformado: decimal(entrada.impostoSeletivo?.impostoInformado ?? "0"),
    impostoSeletivoCalculado,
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

  // Conta exata sobre os números publicados, arredondada uma vez; o exato é o que o diferimento usa.
  const tributoCalculadoExato = avaliar(tratamento.expressaoTributoCalculado, variaveis);
  const tributoCalculado = arredondarValorFiscal(tributoCalculadoExato);
  variaveis.tributoCalculado = tributoCalculado;
  let tributoDevido = tratamento.expressaoTributoDevido?.trim()
    ? arredondarValorFiscal(avaliar(tratamento.expressaoTributoDevido, variaveis))
    : null;

  let diferimento: ResultadoTributo["diferimento"] = null;
  if (
    tratamento.expressaoPercentualDiferimento?.trim() &&
    tratamento.expressaoValorDiferimento?.trim()
  ) {
    // pDif publicado com 4 casas; vDif = arred2(vBC × alíquota publicada ÷ 100 × pDif ÷ 100), uma vez só.
    const percentual = publicarAliquota(
      avaliar(tratamento.expressaoPercentualDiferimento, variaveis),
    );
    const valor = arredondarValorFiscal(
      avaliar(tratamento.expressaoValorDiferimento, {
        ...variaveis,
        percentualDiferimento: percentual,
        tributoCalculado: tributoCalculadoExato,
      }),
    );
    diferimento = { percentual: multiplicarPorCem(percentual), valor };
    // O tributo calculado menos o diferido, descontado uma única vez.
    const devido = tributoCalculado.minus(valor);
    tributoDevido = devido.isNegative() ? ZERO : devido;
  }

  if (!situacao.inGrupoIbsCbs) return null;
  if (tributoDevido === null)
    throw new CalculoForaDoEscopo("tratamento sem expressão de tributo devido");

  const emPercentual = (v: Valor) => (aliquotaDivididaPorCem ? multiplicarPorCem(v) : v);
  // Na suspensão o grupo de redução só existe com ente governamental, e aí `redistribuir` o refaz (zerado):
  // por isso basta o CST do item (o JAR olha a situação da classificação, o que não muda o resultado).
  const comGrupoReducao = situacao.inGrupoReducao && !suspensao;
  return {
    baseCalculo,
    aliquotaEfetiva,
    devidoAntesDaCompraGov: tributoDevido,
    regular: suspensao
      ? tributoRegular(baseCalculo, aliquota ?? ZERO, percentualReducao, aliquotaDivididaPorCem)
      : null,
    resultado: {
      aliquota: suspensao || aliquota === null ? ZERO : emPercentual(aliquota),
      reducao:
        comGrupoReducao && percentualReducao !== null && aliquotaEfetiva !== null
          ? {
              percentualReducao: multiplicarPorCem(percentualReducao),
              aliquotaEfetiva: emPercentual(aliquotaEfetiva),
            }
          : null,
      diferimento,
      tributoDevido: suspensao ? ZERO : tributoDevido,
    },
  };
}

/** `obterGrupoDesoneracao` do JAR: a alíquota efetiva publicada (4 casas) é a que multiplica a base. */
function tributoRegular(
  baseCalculo: Valor,
  aliquota: Valor,
  percentualReducao: Valor | null,
  aliquotaDivididaPorCem: boolean,
): TributoRegular {
  let efetiva = percentualReducao === null ? aliquota : aliquota.mul(UM.minus(percentualReducao));
  if (aliquotaDivididaPorCem) efetiva = publicarAliquota(efetiva);
  return {
    aliquotaEfetiva: aliquotaDivididaPorCem ? multiplicarPorCem(efetiva) : efetiva,
    valor: arredondarValorFiscal(baseCalculo.mul(efetiva)),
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
