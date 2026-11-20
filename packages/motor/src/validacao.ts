import type { EntradaCbsIbs } from "./cbsIbs.ts";
import { decimal, type Valor } from "./decimal.ts";
import { EntradaRecusada } from "./erros.ts";
import { type Data, type TabelasCbsIbs, TRIBUTO_ID, type Vigencia, vigenteEm } from "./tabelas.ts";
import {
  documentoAdmiteImpostoSeletivo,
  ncmAnuladoPorDocumento,
  resolverTipoDfe,
  type TipoDfeResolvido,
  validarNomenclaturaDirigida,
  validarVinculoClassificacao,
} from "./tipoDocumento.ts";

/** Componentes da base (`gComponentesBC`). Ausente em cada um vale como não informado. */
export interface ComponentesBaseCalculo {
  vProd?: string;
  vFrete?: string;
  vSeg?: string;
  vOutro?: string;
  vII?: string;
  vIS?: string;
  vDesc?: string;
  vPIS?: string;
  vCOFINS?: string;
  vICMS?: string;
  vICMSUFDest?: string;
  vFCP?: string;
  vFCPUFDest?: string;
  vICMSMono?: string;
  vISSQN?: string;
}

const TRIBUTO_IS = 1;
const ANO_NOMINAIS = 2027;

type Natureza = "BEM" | "SERVICO" | null;
type Base = "RG" | "IS" | "SN";

/** Catálogo de `ElementoBaseCalculo` do JAR: o que soma ou subtrai, em que ano, natureza e documento. */
const ELEMENTOS: {
  tag: keyof ComponentesBaseCalculo;
  soma: boolean;
  bases: Base[];
  natureza: Natureza;
  anoDe: number;
  anoAte: number;
  documentos: number[];
}[] = [
  {
    tag: "vProd",
    soma: true,
    bases: ["RG", "IS", "SN"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vFrete",
    soma: true,
    bases: ["RG", "IS", "SN"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vSeg",
    soma: true,
    bases: ["RG", "IS", "SN"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vOutro",
    soma: true,
    bases: ["RG", "IS", "SN"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vII",
    soma: true,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55],
  },
  {
    tag: "vIS",
    soma: true,
    bases: ["RG", "SN"],
    natureza: null,
    anoDe: 2027,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vDesc",
    soma: false,
    bases: ["RG", "IS", "SN"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2033,
    documentos: [55, 65],
  },
  {
    tag: "vPIS",
    soma: false,
    bases: ["RG", "IS"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2026,
    documentos: [55, 65],
  },
  {
    tag: "vCOFINS",
    soma: false,
    bases: ["RG", "IS"],
    natureza: null,
    anoDe: 2026,
    anoAte: 2026,
    documentos: [55, 65],
  },
  {
    tag: "vICMS",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55, 65],
  },
  {
    tag: "vICMSUFDest",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55],
  },
  {
    tag: "vFCP",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55, 65],
  },
  {
    tag: "vFCPUFDest",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55],
  },
  {
    tag: "vICMSMono",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "BEM",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55, 65],
  },
  {
    tag: "vISSQN",
    soma: false,
    bases: ["RG", "IS"],
    natureza: "SERVICO",
    anoDe: 2026,
    anoAte: 2032,
    documentos: [55, 65],
  },
];

function recusar(code: string, message: string, status: 400 | 404 | 422): never {
  throw new EntradaRecusada(code, message, status);
}

const emBranco = (s: string | undefined): boolean => s === undefined || s.trim() === "";

/**
 * Valida a operação como `ProcessamentoItemService.processarItem` faz antes de calcular,
 * e devolve a entrada com a base preenchida quando o JAR a deriva (componentes ou Imposto Seletivo).
 * A ordem das recusas é a do JAR: a primeira é a que a bateria confere.
 */
export type EntradaValidada = EntradaCbsIbs & { baseCalculo: string };

export function validarEntrada(entrada: EntradaCbsIbs, tabelas: TabelasCbsIbs): EntradaValidada {
  const data = entrada.data;
  const ano = Number(data.slice(0, 4));
  // O JAR resolve o tpDoc na operação, antes do item. NCM zerado sai nesse momento.
  const tipoDfe = resolverTipoDfe(entrada.tpDoc, data, tabelas);
  const operacao: EntradaCbsIbs = {
    ...entrada,
    ncm: ncmAnuladoPorDocumento(entrada.ncm, tipoDfe),
  };
  let base = operacao.baseCalculo;

  if (possuiComponentes(operacao.componentesBaseCalculo)) {
    base = validarComponentes(operacao, ano, operacao.componentesBaseCalculo);
  } else {
    base = validarBaseLegado(operacao);
  }

  validarNcmNbs(operacao.ncm, operacao.nbs, data, tabelas);
  validarCst(operacao.cst, TRIBUTO_ID.CBS, data, tabelas);
  validarAliquotasNominais(operacao, data, tabelas);

  const classificacao = buscarClassificacao(operacao.cClassTrib, TRIBUTO_ID.CBS, data, tabelas);
  if (!classificacao) {
    recusar(
      "CLASSIFICACAO_NAO_ENCONTRADA",
      `Classificação tributária não encontrada para código ${operacao.cClassTrib} e data ${data} (CBS e IBS)`,
      404,
    );
  }
  validarCstDaClassificacao(
    classificacao,
    operacao.cst,
    operacao.ncm,
    operacao.nbs,
    tabelas,
    "CBS e IBS",
  );
  validarVinculoClassificacao(tipoDfe, classificacao, data, tabelas);

  const tratamento = exigirTratamento(classificacao.id, data, tabelas);
  let efetiva = classificacao;
  if (tratamento.exigeGrupoDesoneracao) {
    const regular = operacao.tributacaoRegular;
    if (!regular) {
      recusar(
        "TRIBUTACAO_REGULAR_NAO_INFORMADA",
        `Dados da tributação regular devem ser informados para cClassTrib ${operacao.cClassTrib} e CST ${operacao.cst}`,
        422,
      );
    }
    const classificacaoRegular = buscarClassificacao(
      regular.cClassTrib,
      TRIBUTO_ID.CBS,
      data,
      tabelas,
    );
    if (!classificacaoRegular) {
      recusar(
        "CLASSIFICACAO_NAO_ENCONTRADA",
        `Classificação tributária não encontrada para código ${regular.cClassTrib} e data ${data} (CBS e IBS)`,
        404,
      );
    }
    validarCstDaClassificacao(
      classificacaoRegular,
      regular.cst,
      operacao.ncm,
      operacao.nbs,
      tabelas,
      "CBS e IBS",
    );
    validarVinculoClassificacao(tipoDfe, classificacaoRegular, data, tabelas);
    const tratamentoRegular = exigirTratamento(classificacaoRegular.id, data, tabelas);
    if (tratamentoRegular.incompativelComSuspensao) {
      recusar(
        "CLASSIFICACAO_INCOMPATIVEL_COM_SUSPENSAO",
        `Classificação tributária (cClassTrib) ${regular.cClassTrib} e situação tributária (CST) ${regular.cst} incompatíveis com suspensão`,
        422,
      );
    }
    efetiva = classificacaoRegular;
  } else if (tipoDfe && operacao.tributacaoRegular) {
    // O grupo não calcula, mas o vínculo do cClassTrib regular é criticado quando há tpDoc.
    const regular = buscarClassificacao(
      operacao.tributacaoRegular.cClassTrib,
      TRIBUTO_ID.CBS,
      data,
      tabelas,
    );
    if (!regular) {
      recusar(
        "CLASSIFICACAO_NAO_ENCONTRADA",
        `Classificação tributária não encontrada para código ${operacao.tributacaoRegular.cClassTrib} e data ${data} (CBS e IBS)`,
        404,
      );
    }
    validarVinculoClassificacao(tipoDfe, regular, data, tabelas);
  }

  if (tipoDfe) {
    validarNomenclaturaDirigida(tipoDfe, efetiva, operacao.ncm, operacao.nbs, data, tabelas, {
      ncm: (codigo) => criticarNcm(codigo, efetiva, data, tabelas),
      nbs: (codigo) => criticarNbs(codigo, efetiva, data, tabelas),
    });
  } else {
    validarNomenclaturaAplicavel(operacao, efetiva, data, tabelas);
  }

  validarImpostoSeletivo(operacao, data, tabelas, tipoDfe);
  return { ...operacao, baseCalculo: base };
}

function possuiComponentes(c: ComponentesBaseCalculo | undefined): c is ComponentesBaseCalculo {
  if (!c) return false;
  return ELEMENTOS.some((e) => c[e.tag] !== undefined);
}

function validarComponentes(
  entrada: EntradaCbsIbs,
  ano: number,
  componentes: ComponentesBaseCalculo,
): string {
  const tpDoc = entrada.tpDoc;
  if (tpDoc !== 55 && tpDoc !== 65) {
    recusar("CAMPO_INVALIDO", "Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)", 400);
  }
  const natureza = naturezaDe(entrada.ncm, entrada.nbs);
  let rgSoma = decimal(0);
  let rgSub = decimal(0);
  let isSoma = decimal(0);
  let isSub = decimal(0);
  for (const elemento of ELEMENTOS) {
    const texto = componentes[elemento.tag];
    if (!compõe(elemento, ano, natureza, tpDoc)) continue;
    if (texto === undefined || decimal(texto).isZero()) continue;
    const valor = decimal(texto);
    const baseRg = elemento.bases.includes("RG");
    const baseIs = elemento.bases.includes("IS");
    if (elemento.soma) {
      if (baseRg) rgSoma = rgSoma.plus(valor);
      if (baseIs) isSoma = isSoma.plus(valor);
    } else {
      if (baseRg) rgSub = rgSub.plus(valor);
      if (baseIs) isSub = isSub.plus(valor);
    }
  }
  const baseRg = rgSoma.minus(rgSub);
  const baseIs = isSoma.minus(isSub);
  if (entrada.impostoSeletivo) {
    if (baseIs.isNegative()) {
      recusar(
        "BASE_CALCULO_NEGATIVA",
        "A base de cálculo do Imposto Seletivo calculada a partir dos componentes é negativa",
        422,
      );
    }
    const declarada = entrada.impostoSeletivo.baseCalculo;
    if (declarada !== undefined && !decimal(declarada).equals(baseIs)) {
      recusar(
        "BASE_CALCULO_COMPONENTES_INCONSISTENTE",
        `A base de cálculo declarada (${textoValor(decimal(declarada))}) diverge da base calculada a partir dos componentes informados (${textoValor(baseIs)})`,
        422,
      );
    }
    return declarada ?? baseIs.toString();
  }
  if (baseRg.isNegative()) {
    recusar(
      "BASE_CALCULO_NEGATIVA",
      "A base de cálculo calculada a partir dos componentes é negativa",
      422,
    );
  }
  if (entrada.baseCalculo !== undefined && !decimal(entrada.baseCalculo).equals(baseRg)) {
    recusar(
      "BASE_CALCULO_COMPONENTES_INCONSISTENTE",
      `A base de cálculo declarada (${textoValor(decimal(entrada.baseCalculo))}) diverge da base calculada a partir dos componentes informados (${textoValor(baseRg)})`,
      422,
    );
  }
  return entrada.baseCalculo ?? baseRg.toString();
}

function compõe(
  elemento: (typeof ELEMENTOS)[number],
  ano: number,
  natureza: Natureza,
  tpDoc: number,
): boolean {
  const anoOk = ano >= elemento.anoDe && ano <= elemento.anoAte;
  const naturezaOk = elemento.natureza === null || elemento.natureza === natureza;
  return anoOk && naturezaOk && elemento.documentos.includes(tpDoc);
}

/** Como `BaseCalculoComponentesInconsistenteException.texto`: 2 casas quando o valor cabe nelas. */
function textoValor(v: Valor): string {
  const casas = v.isZero() ? 0 : v.decimalPlaces();
  return casas <= 2 ? v.toFixed(2) : v.toFixed(casas);
}

function naturezaDe(ncm: string | undefined, nbs: string | undefined): Natureza {
  const temNcm = !emBranco(ncm);
  const temNbs = !emBranco(nbs);
  if (temNcm && temNbs) return null;
  if (temNcm) return "BEM";
  if (temNbs) return "SERVICO";
  return null;
}

function validarBaseLegado(entrada: EntradaCbsIbs): string {
  const imposto = entrada.impostoSeletivo;
  if (!imposto) {
    if (entrada.baseCalculo === undefined) {
      recusar(
        "BASE_CALCULO_NAO_INFORMADA",
        "A base de cálculo de CBS e IBS deve ser informada quando o grupo do Imposto Seletivo não é informado",
        422,
      );
    }
    return entrada.baseCalculo;
  }
  if (imposto.baseCalculo === undefined) {
    recusar(
      "ENTRADA_INVALIDA",
      "A base de cálculo do Imposto Seletivo deve ser informada quando o grupo de Imposto Seletivo é informado",
      422,
    );
  }
  const informado = imposto.impostoInformado ?? "0";
  if (entrada.baseCalculo === undefined) {
    return decimal(imposto.baseCalculo).plus(decimal(informado)).toString();
  }
  if (imposto.impostoInformado !== undefined) {
    const soma = decimal(imposto.baseCalculo).plus(decimal(imposto.impostoInformado));
    if (!decimal(entrada.baseCalculo).equals(soma)) {
      recusar(
        "BASE_CALCULO_INCONSISTENTE",
        `A base de cálculo de CBS e IBS informada ${comoBigDecimal(entrada.baseCalculo)} difere da soma da base de cálculo do Imposto Seletivo ${comoBigDecimal(imposto.baseCalculo)} com o Imposto Seletivo informado ${comoBigDecimal(imposto.impostoInformado)}`,
        422,
      );
    }
  } else if (decimal(entrada.baseCalculo).lessThan(decimal(imposto.baseCalculo))) {
    recusar(
      "BASE_CALCULO_MENOR_QUE_IS",
      `A base de cálculo de CBS e IBS informada ${comoBigDecimal(entrada.baseCalculo)} é menor que a base de cálculo do Imposto Seletivo ${comoBigDecimal(imposto.baseCalculo)}`,
      422,
    );
  }
  return entrada.baseCalculo;
}

/** `BigDecimal.toString()` do que o JSON mandou: a escala do texto, sem notação científica. */
function comoBigDecimal(texto: string): string {
  if (/^-?\d+(\.\d+)?$/.test(texto)) return texto;
  return decimal(texto).toFixed();
}

function validarNcmNbs(
  ncm: string | undefined,
  nbs: string | undefined,
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  const temNcm = !emBranco(ncm);
  const temNbs = !emBranco(nbs);
  if (temNcm && temNbs) {
    recusar(
      "NCM_NBS_SIMULTANEAS",
      "Não é permitido informar NCM e NBS simultaneamente para um item",
      422,
    );
  }
  if (temNcm && ncm && !existeNcm(ncm, data, tabelas)) {
    recusar("NCM_NAO_ENCONTRADA", `NCM de código ${ncm} não encontrada para a data ${data}`, 404);
  }
  if (temNbs && nbs && !existeNbs(nbs, data, tabelas)) {
    recusar("NBS_NAO_ENCONTRADA", `NBS de código ${nbs} não encontrada para a data ${data}`, 404);
  }
}

function existeNcm(codigo: string, data: Data, tabelas: TabelasCbsIbs): boolean {
  if (tabelas.ncmVigencias) {
    return tabelas.ncmVigencias.some((n) => n.codigo === codigo && vigenteEm(n, data));
  }
  return tabelas.ncms.includes(codigo);
}

function existeNbs(codigo: string, data: Data, tabelas: TabelasCbsIbs): boolean {
  if (!tabelas.nbsVigencias) return false;
  return tabelas.nbsVigencias.some((n) => n.codigo === codigo && vigenteEm(n, data));
}

function validarCst(cst: string, tributoId: number, data: Data, tabelas: TabelasCbsIbs): void {
  const existe = tabelas.situacoes.some(
    (s) =>
      s.codigo === cst &&
      vigenteEm(s, data) &&
      tabelas.tributosSituacoes.some(
        (ts) => ts.situacaoId === s.id && ts.tributoId === tributoId && vigenteEm(ts, data),
      ),
  );
  if (!existe) {
    const nome = tributoId === TRIBUTO_IS ? "Imposto Seletivo" : "CBS e IBS";
    recusar(
      "CST_NAO_ENCONTRADO",
      `Situação tributária (CST) não encontrada para código ${cst} e data ${data} (${nome})`,
      404,
    );
  }
}

function validarAliquotasNominais(
  entrada: EntradaCbsIbs,
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  const ano = Number(data.slice(0, 4));
  if (ano < ANO_NOMINAIS) {
    if (informouNominais(entrada)) {
      recusar(
        "ALIQUOTAS_NOMINAIS_INDEVIDAS",
        "As alíquotas nominais não podem ser informadas para operações com fato gerador anterior a 01/01/2027, pois a calculadora resolve as alíquotas vigentes",
        422,
      );
    }
    return;
  }
  const situacao = tabelas.situacoes.find(
    (s) =>
      s.codigo === entrada.cst &&
      vigenteEm(s, data) &&
      tabelas.tributosSituacoes.some(
        (ts) => ts.situacaoId === s.id && ts.tributoId === TRIBUTO_ID.CBS && vigenteEm(ts, data),
      ),
  );
  if (!situacao?.inGrupoIbsCbs) return;
  const a = entrada.aliquotasNominais;
  if (!a || a.cbs === undefined || a.ibsEstadual === undefined || a.ibsMunicipal === undefined) {
    recusar(
      "ALIQUOTAS_NOMINAIS_OBRIGATORIAS",
      "As alíquotas nominais (os três campos cbs, ibsEstadual e ibsMunicipal) devem ser informadas para operações com fato gerador a partir de 01/01/2027",
      422,
    );
  }
}

function informouNominais(entrada: EntradaCbsIbs): boolean {
  const a = entrada.aliquotasNominais;
  if (!a) return false;
  const is = a.impostoSeletivo;
  return (
    a.cbs !== undefined ||
    a.ibsEstadual !== undefined ||
    a.ibsMunicipal !== undefined ||
    is?.adValorem !== undefined ||
    is?.adRem !== undefined
  );
}

function buscarClassificacao(
  codigo: string,
  tributoId: number,
  data: Data,
  tabelas: TabelasCbsIbs,
) {
  const tributoVigente = tabelas.tributos.some((t) => t.id === tributoId && vigenteEm(t, data));
  return tabelas.classificacoes.find(
    (c) =>
      c.codigo === codigo &&
      vigenteEm(c, data) &&
      tributoVigente &&
      tabelas.situacoes.some(
        (s) =>
          s.id === c.situacaoId &&
          vigenteEm(s, data) &&
          tabelas.tributosSituacoes.some(
            (ts) => ts.situacaoId === s.id && ts.tributoId === tributoId && vigenteEm(ts, data),
          ),
      ),
  );
}

function validarCstDaClassificacao(
  classificacao: TabelasCbsIbs["classificacoes"][number],
  cst: string,
  ncm: string | undefined,
  nbs: string | undefined,
  tabelas: TabelasCbsIbs,
  tributo: string,
): void {
  if (emBranco(ncm) && emBranco(nbs)) return;
  const situacao = tabelas.situacoes.find((s) => s.id === classificacao.situacaoId);
  if (situacao && situacao.codigo !== cst) {
    recusar(
      "CLASSIFICACAO_NAO_VINCULADA_CST",
      `Classificação tributária (cClassTrib) de código ${classificacao.codigo} não está vinculada à situação tributária (CST) de código ${cst} (${tributo})`,
      422,
    );
  }
}

function exigirTratamento(classificacaoId: number, data: Data, tabelas: TabelasCbsIbs) {
  const vinculo = tabelas.tratamentosClassificacoes.find(
    (t) => t.classificacaoId === classificacaoId && vigenteEm(t, data),
  );
  if (!vinculo) {
    recusar(
      "TRATAMENTO_NAO_ENCONTRADO",
      `Tratamento tributário não encontrado para classificação tributária com id ${classificacaoId} e data ${data}`,
      404,
    );
  }
  const tratamento = tabelas.tratamentos.find((t) => t.id === vinculo.tratamentoId);
  if (!tratamento) {
    recusar(
      "TRATAMENTO_NAO_ENCONTRADO",
      `Tratamento tributário com id ${vinculo.tratamentoId} não encontrado`,
      404,
    );
  }
  return tratamento;
}

/** Sem `tpDoc`, a crítica é a de `NcmAplicavelService` / `NbsAplicavelService`. */
function validarNomenclaturaAplicavel(
  entrada: EntradaCbsIbs,
  classificacao: TabelasCbsIbs["classificacoes"][number],
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  const ncm = entrada.ncm;
  const nbs = entrada.nbs;
  const semNcm = emBranco(ncm);
  const semNbs = emBranco(nbs);
  // Sem os dois, o JAR critica os dois anexos; com um só, critica o que foi informado.
  if (semNbs) criticarNcm(ncm, classificacao, data, tabelas);
  if (semNcm) criticarNbs(nbs, classificacao, data, tabelas);
}

function criticarNcm(
  ncm: string | undefined,
  classificacao: TabelasCbsIbs["classificacoes"][number],
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  if (!tabelas.ncmAplicavel) return;
  const linhas = tabelas.ncmAplicavel.filter(
    (a) => a.classificacaoId === classificacao.id && vigenteEm(a, data),
  );
  const temAnexo = linhas.length > 0;
  const completo = (ncm ?? "").length === 8;
  if (temAnexo && !completo)
    recusar("NCM_COMPLETO_NAO_INFORMADO", "NCM completo não informado", 422);
  if (!completo || !temAnexo || !ncm) return;
  if (ncmRecusado(ncm, classificacao.id, data, tabelas)) {
    recusar(
      "NCM_NAO_VINCULADA",
      `NCM de código ${ncm} não vinculada à Classificação Tributária de código ${classificacao.codigo} (CBS e IBS)`,
      422,
    );
  }
}

function criticarNbs(
  nbs: string | undefined,
  classificacao: TabelasCbsIbs["classificacoes"][number],
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  if (!tabelas.nbsAplicavel) return;
  const linhas = tabelas.nbsAplicavel.filter(
    (a) => a.classificacaoId === classificacao.id && vigenteEm(a, data),
  );
  const temAnexo = linhas.length > 0;
  const completo = (nbs ?? "").length === 9;
  if (temAnexo && !completo)
    recusar("NBS_COMPLETO_NAO_INFORMADO", "NBS completo não informado", 422);
  if (!completo || !temAnexo || !nbs) return;
  if (nbsRecusada(nbs, classificacao.id, data, tabelas)) {
    recusar(
      "NBS_NAO_VINCULADA",
      `NBS de código ${nbs} não vinculada à Classificação Tributária de código ${classificacao.codigo} (CBS e IBS)`,
      422,
    );
  }
}

type Linha = Vigencia & { id: number; codigo: string; classificacaoId: number };
type Excecao = Vigencia & { codigo: string; linhaId: number };

/** Rejeita quando o código não consta do anexo vigente, ou quando a exceção vigente o tira e não há outro vínculo livre. */
function codigoRecusado(
  codigo: string,
  classificacaoId: number,
  data: Data,
  linhas: readonly Linha[],
  excecoes: readonly Excecao[],
): boolean {
  const cobre = (prefixo: string) => codigo.startsWith(prefixo);
  const vigentes = linhas.filter(
    (l) => l.classificacaoId === classificacaoId && vigenteEm(l, data) && cobre(l.codigo),
  );
  const excecaoVigente = (linhaId: number) =>
    excecoes.some((e) => e.linhaId === linhaId && vigenteEm(e, data) && cobre(e.codigo));
  // A exceção não exige vigência do vínculo pai, como a consulta do JAR.
  const atingido = linhas.some(
    (l) =>
      l.classificacaoId === classificacaoId &&
      cobre(l.codigo) &&
      excecoes.some((e) => e.linhaId === l.id && vigenteEm(e, data) && cobre(e.codigo)),
  );
  const livre = vigentes.some((l) => !excecaoVigente(l.id));
  return vigentes.length === 0 || (atingido && !livre);
}

function ncmRecusado(ncm: string, classificacaoId: number, data: Data, tabelas: TabelasCbsIbs) {
  const linhas = (tabelas.ncmAplicavel ?? []).map((a) => ({ ...a, codigo: a.ncm }));
  const excecoes = (tabelas.excecoesNcmAplicavel ?? []).map((e) => ({
    ...e,
    codigo: e.ncm,
    linhaId: e.ncmAplicavelId,
  }));
  return codigoRecusado(ncm, classificacaoId, data, linhas, excecoes);
}

function nbsRecusada(nbs: string, classificacaoId: number, data: Data, tabelas: TabelasCbsIbs) {
  const linhas = (tabelas.nbsAplicavel ?? []).map((a) => ({ ...a, codigo: a.nbs }));
  const excecoes = (tabelas.excecoesNbsAplicavel ?? []).map((e) => ({
    ...e,
    codigo: e.nbs,
    linhaId: e.nbsAplicavelId,
  }));
  return codigoRecusado(nbs, classificacaoId, data, linhas, excecoes);
}

function validarImpostoSeletivo(
  entrada: EntradaCbsIbs,
  data: Data,
  tabelas: TabelasCbsIbs,
  tipoDfe: TipoDfeResolvido | null,
): void {
  const grupo = entrada.impostoSeletivo;
  if (grupo) {
    validarCst(grupo.cst, TRIBUTO_IS, data, tabelas);
    const classificacao = buscarClassificacao(grupo.cClassTrib, TRIBUTO_IS, data, tabelas);
    if (!classificacao) {
      recusar(
        "CLASSIFICACAO_NAO_ENCONTRADA",
        `Classificação tributária não encontrada para código ${grupo.cClassTrib} e data ${data} (Imposto Seletivo)`,
        404,
      );
    }
    const situacao = tabelas.situacoes.find((s) => s.id === classificacao.situacaoId);
    if (situacao && situacao.codigo !== grupo.cst) {
      recusar(
        "CLASSIFICACAO_NAO_VINCULADA_CST",
        `Classificação tributária (cClassTrib) de código ${classificacao.codigo} não está vinculada à situação tributária (CST) de código ${grupo.cst} (Imposto Seletivo)`,
        422,
      );
    }
  }

  const nominais = grupo ? entrada.aliquotasNominais?.impostoSeletivo : undefined;
  if (nominais?.adRem !== undefined && emBranco(grupo?.unidade)) {
    recusar(
      "ENTRADA_INVALIDA",
      "A unidade de medida do Imposto Seletivo deve ser informada quando a alíquota ad rem é informada pelo usuário",
      422,
    );
  }

  const tipo = !emBranco(entrada.ncm) ? "NCM" : "NBS";
  const codigo = !emBranco(entrada.ncm) ? entrada.ncm : (entrada.nbs ?? "null");
  const resolvida = aliquotaSeletivaResolvida(entrada, data, tabelas);
  const ano = Number(data.slice(0, 4));
  if (tipoDfe && !documentoAdmiteImpostoSeletivo(tipoDfe) && resolvida.alguma) {
    recusar(
      "IMPOSTO_SELETIVO_NAO_ADMITIDO_TIPO_DFE",
      `O tipo de documento fiscal (tpDoc) ${tipoDfe.tipo} não admite Imposto Seletivo, exigido para ${tipo} de código ${codigo}`,
      422,
    );
  }
  if (!resolvida.alguma && ano >= ANO_NOMINAIS && incidenciaSeletiva(entrada, data, tabelas)) {
    if (!grupo) {
      recusar(
        "IS_NAO_INFORMADO",
        `Dados do Imposto Seletivo devem ser informados para ${tipo} ${codigo} e data ${data}`,
        422,
      );
    }
    recusar(
      "ALIQUOTA_IS_NAO_INFORMADA",
      `A alíquota do Imposto Seletivo deve ser informada em aliquotasNominais.impostoSeletivo para ${tipo} ${codigo} e data ${data}, pois ainda não foi definida em lei`,
      422,
    );
  }
  if (resolvida.alguma && !grupo) {
    recusar(
      "IS_NAO_INFORMADO",
      `Dados do Imposto Seletivo devem ser informados para ${tipo} ${codigo} e data ${data}`,
      422,
    );
  }
  if (resolvida.alguma && grupo) validarQuantidadeUnidade(entrada, resolvida.adRem);
}

function validarQuantidadeUnidade(entrada: EntradaCbsIbs, adRem: boolean): void {
  const grupo = entrada.impostoSeletivo;
  if (adRem && grupo) {
    if (grupo.quantidade === undefined) {
      recusar(
        "ENTRADA_INVALIDA",
        "A quantidade do Imposto Seletivo deve ser informada para alíquota ad rem",
        422,
      );
    }
    if (decimal(grupo.quantidade).lessThanOrEqualTo(0)) {
      recusar(
        "ENTRADA_INVALIDA",
        "A quantidade do Imposto Seletivo deve ser maior do que zero para alíquota ad rem",
        422,
      );
    }
    if (emBranco(grupo.unidade)) {
      recusar(
        "ENTRADA_INVALIDA",
        "A unidade de medida do Imposto Seletivo deve ser informada para alíquota ad rem",
        422,
      );
    }
  }
  if (entrada.quantidade !== undefined && decimal(entrada.quantidade).lessThanOrEqualTo(0)) {
    recusar("ENTRADA_INVALIDA", "A quantidade do item deve ser maior do que zero", 422);
  }
}

/**
 * Ad valorem e ad rem resolvidos (nominal ou a linha vencedora da tabela, com valor), como
 * `analisarAliquotaImpostoSeletivo`. Linha com valor nulo não resolve a taxa.
 */
function aliquotaSeletivaResolvida(
  entrada: EntradaCbsIbs,
  data: Data,
  tabelas: TabelasCbsIbs,
): { alguma: boolean; adRem: boolean } {
  const nominais = entrada.impostoSeletivo ? entrada.aliquotasNominais?.impostoSeletivo : undefined;
  const ncm = entrada.ncm;
  const tabela =
    ncm?.length === 8 && tabelas.ncms.includes(ncm)
      ? {
          adValorem: linhaComValor(
            ncm,
            data,
            tabelas.aliquotasAdValoremProduto,
            tabelas.excecoesAdValoremProduto,
          ),
          adRem: linhaComValor(
            ncm,
            data,
            tabelas.aliquotasAdRemProduto,
            tabelas.excecoesAdRemProduto,
          ),
        }
      : { adValorem: false, adRem: false };
  const adValorem =
    nominais?.adValorem !== undefined || (nominais?.adValorem === undefined && tabela.adValorem);
  const adRem = nominais?.adRem !== undefined || (nominais?.adRem === undefined && tabela.adRem);
  return { alguma: adValorem || adRem, adRem };
}

/** Incidência: existe linha (mesmo com valor ainda nulo), como `existeIncidenciaImpostoSeletivo`. */
function incidenciaSeletiva(entrada: EntradaCbsIbs, data: Data, tabelas: TabelasCbsIbs): boolean {
  const ncm = entrada.ncm;
  if (ncm?.length === 8 && tabelas.ncms.includes(ncm)) {
    return (
      linhaExiste(ncm, data, tabelas.aliquotasAdValoremProduto, tabelas.excecoesAdValoremProduto) ||
      linhaExiste(ncm, data, tabelas.aliquotasAdRemProduto, tabelas.excecoesAdRemProduto)
    );
  }
  return false;
}

type Produto = Vigencia & { id: number; ncm: string; tributoId: number; valor: string | null };
type ExcecaoProduto = Vigencia & { ncm: string; produtoId: number };

function candidatos(
  ncm: string,
  data: Data,
  produtos: readonly Produto[],
  excecoes: readonly ExcecaoProduto[],
): Produto[] {
  const cobre = (prefixo: string, codigo: string) => codigo.startsWith(prefixo);
  const exceto = (produtoId: number, codigo: string) =>
    excecoes.some((e) => e.produtoId === produtoId && vigenteEm(e, data) && cobre(e.ncm, codigo));
  return produtos.filter(
    (p) =>
      p.tributoId === TRIBUTO_IS &&
      cobre(p.ncm, ncm) &&
      vigenteEm(p, data) &&
      !exceto(p.id, ncm) &&
      !exceto(p.id, p.ncm),
  );
}

function linhaExiste(
  ncm: string,
  data: Data,
  produtos: readonly Produto[],
  excecoes: readonly ExcecaoProduto[],
): boolean {
  return candidatos(ncm, data, produtos, excecoes).length > 0;
}

function linhaComValor(
  ncm: string,
  data: Data,
  produtos: readonly Produto[],
  excecoes: readonly ExcecaoProduto[],
): boolean {
  const linhas = candidatos(ncm, data, produtos, excecoes);
  linhas.sort((a, b) => b.ncm.length - a.ncm.length || a.id - b.id);
  return linhas[0]?.valor != null;
}
