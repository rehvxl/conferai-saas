import { decimal, type Valor } from "../decimal.ts";
import { vigenteEm } from "../tabelas.ts";
import { totalizar } from "./calculoItem.ts";
import {
  fatorTransicaoCompraGov,
  permiteNcmZero,
  regimeApuracao,
  siglaVigente,
} from "./consultas.ts";
import { type ErroDetalhe, erroDetalhe, OperacaoSimplesRecusada } from "./erros.ts";
import type { Contexto } from "./interno.ts";
import { processarItem } from "./item.ts";
import {
  avisosDaOperacao,
  lerLinha,
  motivoForaDoEscopo,
  validarCamposGlobais,
  validarDocumento,
  validarQuantidadeItens,
  validarRegime,
} from "./operacao.ts";
import type { TabelasSimples } from "./tabelas.ts";
import type { OperacaoSimples, ResolucaoAliquotaItem, ResultadoSimples } from "./tipos.ts";
import { AVISO_PGDAS_D } from "./tipos.ts";
import { inteiro } from "./util.ts";

export function calcularSimples(
  operacao: OperacaoSimples,
  tabelas: TabelasSimples,
): ResultadoSimples {
  // 1. Validação global.
  const erros: ErroDetalhe[] = [];
  const data = validarCamposGlobais(operacao, erros);
  const documento = validarDocumento(operacao, data, erros, tabelas);
  if (documento) {
    validarRegime(operacao, documento.vocabulario, erros);
    validarQuantidadeItens(operacao, documento.maximoItens, erros);
  }
  if (erros.length > 0 || !documento || data === null) throw new OperacaoSimplesRecusada(erros);

  const vocabulario = documento.vocabulario;
  const tpDoc = inteiro(operacao.tpDoc) ?? 0;
  const siglaDfe = siglaVigente(tabelas, documento.tipoDfeId, data);
  const ncmZero = permiteNcmZero(tabelas, documento.tipoDfeId, data);
  const crt = inteiro(operacao.CRT);
  const tpRegime = inteiro(operacao.tpRegimeIBSCBS);
  const opSimpNac = inteiro(operacao.opSimpNac);
  const regApIbsCbs = inteiro(operacao.regApIBSCBSSN);
  const regApTrib = inteiro(operacao.regApTribSN);

  // 2. Regime de apuração.
  const regime = regimeApuracao(tabelas, vocabulario, crt, tpRegime, opSimpNac, regApIbsCbs, data);
  if (!regime) {
    throw new OperacaoSimplesRecusada([
      erroDetalhe(
        "OPERACAO_FORA_ESCOPO",
        `#/${vocabulario === "NFSE" ? "opSimpNac" : "CRT"}`,
        `Operação fora do escopo do cálculo do Simples Nacional: ${motivoForaDoEscopo(vocabulario, crt, tpRegime, opSimpNac, regApIbsCbs, data)}.`,
      ),
    ]);
  }
  const calculaTributos = regime.calculaTributos;

  // 3. Fator de transição da compra governamental.
  const tpEnteGov = inteiro(operacao.tpEnteGov);
  let fatorTransicao: Valor | null = null;
  if (tpEnteGov !== null && tpEnteGov !== 1) {
    const fator = fatorTransicaoCompraGov(tabelas, data);
    if (fator === undefined) {
      throw new OperacaoSimplesRecusada([
        erroDetalhe(
          "COMPRA_GOV_SEM_VIGENCIA",
          "#/tpEnteGov",
          `Não há parametrização de transição de compra governamental vigente para a data '${data}'.`,
        ),
      ]);
    }
    fatorTransicao = decimal(fator);
  }

  // 4. Linha de alíquotas: só quando o regime calcula tributos.
  const linha = calculaTributos ? lerLinha(operacao.aliquotasEfetivas) : null;
  const situacoes = calculaTributos
    ? tabelas.situacoesIssParAliquota
        .filter((s) => vigenteEm(s, data))
        .sort((a, b) => a.ordem - b.ordem || a.id - b.id)
    : [];
  const avisos = linha
    ? avisosDaOperacao(vocabulario, regime, crt, tpRegime, opSimpNac, regApIbsCbs, regApTrib, linha)
    : [];

  // 5. Itens.
  const contexto: Contexto = {
    data,
    tpDoc,
    regime,
    tpEnteGov,
    fatorTransicao,
    vocabulario,
    admiteImpostoSeletivo: documento.admiteImpostoSeletivo,
    casasAliquota: documento.casasAliquota,
    siglaDfe,
    permiteNcmZero: ncmZero,
    tabelas,
    linha,
    situacoes,
    fatosDaOperacao: new Map(
      [
        ["CRT", crt],
        ["regApIBSCBSSN", regApIbsCbs],
        ["regApTribSN", regApTrib],
      ].filter((f): f is [string, number] => f[1] !== null),
    ),
  };
  const itens = (operacao.itens ?? []).map((item, i) => processarItem(item ?? {}, i, contexto));
  const objetos = itens.map((i) => i.objeto).sort((a, b) => a.nObj - b.nObj);

  const oper: ResultadoSimples["oper"] = {
    data: operacao.data ?? "",
    tpDoc: operacao.tpDoc ?? "",
    regimeApuracao: regime.codigo,
  };
  if (operacao.CRT != null) oper.CRT = operacao.CRT;
  if (operacao.tpRegimeIBSCBS != null) oper.tpRegimeIBSCBS = operacao.tpRegimeIBSCBS;
  if (operacao.opSimpNac != null) oper.opSimpNac = operacao.opSimpNac;
  if (operacao.regApIBSCBSSN != null) oper.regApIBSCBSSN = operacao.regApIBSCBSSN;
  if (operacao.regApTribSN != null) oper.regApTribSN = operacao.regApTribSN;
  if (operacao.tpEnteGov != null) oper.tpEnteGov = operacao.tpEnteGov;

  const resultado: ResultadoSimples = {
    oper,
    objetos,
    pgdasD: { aliquotaEfetivaCoberta: false, aviso: AVISO_PGDAS_D },
  };
  if (linha) {
    resultado.resolucaoAliquotas = {
      fatorR: linha.fatorR,
      indSublimite: linha.impedimentoSublimite,
      itens: itens.map((i) => i.resolucao).filter((r): r is ResolucaoAliquotaItem => r !== null),
      avisos,
    };
  }
  const total = totalizar(objetos);
  if (total) resultado.total = total;
  if (tabelas.versaoTabelas !== undefined) resultado.versaoTabelas = tabelas.versaoTabelas;
  return resultado;
}

export { AVISO_PGDAS_D } from "./tipos.ts";
