import { decimal } from "../decimal.ts";
import type { Data } from "../tabelas.ts";
import type { CodigoVsn } from "./codigosVsn.ts";
import { tiposDfeCalculo, tpDocSemTratamentoCalculadora } from "./consultas.ts";
import { type ErroDetalhe, erroDetalhe, OperacaoSimplesRecusada } from "./erros.ts";
import {
  type Aliq,
  type AnexoLinha,
  DESCRICAO_FORMATO_ALIQUOTA,
  FORMATO_ALIQUOTA,
  type Linha,
  NFSE_OPTANTES,
  type Par,
} from "./interno.ts";
import type { RegimeApuracao, TabelasSimples, VocabularioRegime } from "./tabelas.ts";

import type {
  AliquotasEfetivas,
  AnexoComIssEntrada,
  OperacaoSimples,
  ParAliquotasEntrada,
} from "./tipos.ts";
import { dataIso, informado, inteiro, type Txt, textoIntegral } from "./util.ts";

export function validarCamposGlobais(operacao: OperacaoSimples, erros: ErroDetalhe[]): Data | null {
  if (!informado(operacao.id)) {
    erros.push(
      erroDetalhe("DADO_GLOBAL_AUSENTE", "#/id", "O identificador da operação (id) é obrigatório."),
    );
  }
  if (!informado(operacao.versao)) {
    erros.push(
      erroDetalhe("DADO_GLOBAL_AUSENTE", "#/versao", "A versão do payload (versao) é obrigatória."),
    );
  }
  let data: Data | null = null;
  if (!informado(operacao.data)) {
    erros.push(erroDetalhe("DATA_INVALIDA", "#/data", "A data do fato gerador é obrigatória."));
  } else {
    data = dataIso(operacao.data);
    if (data === null) {
      erros.push(
        erroDetalhe(
          "DATA_INVALIDA",
          "#/data",
          `Data inválida, recebido: '${operacao.data}' (esperado YYYY-MM-DD).`,
        ),
      );
    }
  }
  if (informado(operacao.tpEnteGov)) {
    const ente = inteiro(operacao.tpEnteGov);
    if (ente === null || ente < 1 || ente > 4) {
      erros.push(
        erroDetalhe(
          "TPENTEGOV_INVALIDO",
          "#/tpEnteGov",
          `Tipo de ente governamental inválido, recebido: '${operacao.tpEnteGov}' (esperado 1, 2, 3 ou 4).`,
        ),
      );
    }
  }
  if (!operacao.itens || operacao.itens.length === 0) {
    erros.push(
      erroDetalhe(
        "ITENS_VAZIOS",
        "#/itens",
        "A lista de itens é obrigatória e não pode estar vazia.",
      ),
    );
  }
  return data;
}

export interface Documento {
  tipoDfeId: number;
  vocabulario: VocabularioRegime;
  casasAliquota: number | null;
  maximoItens: number | null;
  admiteImpostoSeletivo: boolean;
}

export function validarDocumento(
  operacao: OperacaoSimples,
  data: Data | null,
  erros: ErroDetalhe[],
  tabelas: TabelasSimples,
): Documento | null {
  if (!informado(operacao.tpDoc)) {
    erros.push(
      erroDetalhe(
        "TPDOC_AUSENTE",
        "#/tpDoc",
        "O tipo de documento fiscal (tpDoc) é obrigatório e não foi informado.",
      ),
    );
    return null;
  }
  const tpDoc = inteiro(operacao.tpDoc);
  if (tpDoc !== null && data !== null && tpDocSemTratamentoCalculadora(tabelas, tpDoc, data)) {
    erros.push(
      erroDetalhe(
        "TPDOC_NAO_SUPORTADO",
        "#/tpDoc",
        `Tipo de documento fiscal (tpDoc) de código ${tpDoc} ainda não possui tratamento implementado no cálculo do Simples Nacional.`,
      ),
    );
    return null;
  }
  const naoSuportado = (): void => {
    erros.push(
      erroDetalhe(
        "TPDOC_NAO_SUPORTADO",
        "#/tpDoc",
        `Tipo de documento não suportado pelo cálculo do Simples Nacional, recebido: '${operacao.tpDoc}'.`,
      ),
    );
  };
  if (tpDoc === null || data === null) {
    if (tpDoc === null) naoSuportado();
    return null;
  }
  const calculo = tiposDfeCalculo(tabelas, tpDoc, data)[0];
  if (!calculo) {
    naoSuportado();
    return null;
  }
  return {
    tipoDfeId: calculo.tipoDfeId,
    vocabulario: calculo.vocabulario,
    casasAliquota: calculo.casasAliquota,
    maximoItens: calculo.maximoItens,
    admiteImpostoSeletivo: calculo.admiteImpostoSeletivo,
  };
}

export function validarQuantidadeItens(
  operacao: OperacaoSimples,
  maximo: number | null,
  erros: ErroDetalhe[],
): void {
  const n = operacao.itens?.length ?? 0;
  if (maximo !== null && operacao.itens && n > maximo) {
    erros.push(
      erroDetalhe(
        "QUANTIDADE_ITENS_INVALIDA",
        "#/itens",
        `O documento ${(operacao.tpDoc ?? "").trim()} admite ${maximo === 1 ? "exatamente 1 item" : `no máximo ${maximo} itens`}, recebidos ${n}.`,
      ),
    );
  }
}

export function proibido(valor: Txt, campo: string, documento: string, erros: ErroDetalhe[]): void {
  if (informado(valor)) {
    erros.push(
      erroDetalhe(
        "CAMPO_REGIME_PROIBIDO",
        `#/${campo}`,
        `O campo ${campo} não pertence ao vocabulário de regime do ${documento}, recebido: '${valor}'.`,
      ),
    );
  }
}

export function validarRegime(
  operacao: OperacaoSimples,
  vocabulario: VocabularioRegime,
  erros: ErroDetalhe[],
): void {
  if (vocabulario === "NFSE") {
    proibido(operacao.CRT, "CRT", "NFS-e", erros);
    proibido(operacao.tpRegimeIBSCBS, "tpRegimeIBSCBS", "NFS-e", erros);
    validarRegimeNfse(operacao, erros);
  } else {
    proibido(operacao.opSimpNac, "opSimpNac", "documento com CRT", erros);
    proibido(operacao.regApIBSCBSSN, "regApIBSCBSSN", "documento com CRT", erros);
    proibido(operacao.regApTribSN, "regApTribSN", "documento com CRT", erros);
    validarRegimeCrt(operacao, erros);
  }
}

export function validarRegimeCrt(operacao: OperacaoSimples, erros: ErroDetalhe[]): void {
  const crt = inteiro(operacao.CRT);
  if (crt === null || crt < 1 || crt > 4) {
    erros.push(
      erroDetalhe(
        "CRT_INVALIDO",
        "#/CRT",
        `O Código de Regime Tributário (CRT) é obrigatório e deve ser 1, 2, 3 ou 4, recebido: '${operacao.CRT ?? "null"}'.`,
      ),
    );
    return;
  }
  if (!informado(operacao.tpRegimeIBSCBS)) return;
  const tpRegime = inteiro(operacao.tpRegimeIBSCBS);
  if (tpRegime === null || (tpRegime !== 1 && tpRegime !== 2)) {
    erros.push(
      erroDetalhe(
        "TPREGIMEIBSCBS_INVALIDO",
        "#/tpRegimeIBSCBS",
        `Tipo de regime de apuração do IBS/CBS inválido, recebido: '${operacao.tpRegimeIBSCBS}' (esperado 1 ou 2).`,
      ),
    );
    return;
  }
  const incompativel = (detalhe: string): void => {
    erros.push(erroDetalhe("TPREGIMEIBSCBS_INCOMPATIVEL", "#/tpRegimeIBSCBS", detalhe));
  };
  if (crt === 4) {
    incompativel(
      tpRegime === 2
        ? "CRT=4 (MEI) não admite tpRegimeIBSCBS algum (regras C21a-10 e C21a-30 da NT 2026.005)."
        : "CRT=4 (MEI) não admite tpRegimeIBSCBS algum (regra C21a-30 da NT 2026.005).",
    );
  } else if ((crt === 1 || crt === 2) && tpRegime === 2) {
    incompativel(`CRT=${crt} não admite tpRegimeIBSCBS=2 (regra C21a-10 da NT 2026.005).`);
  } else if (crt === 3 && tpRegime === 1) {
    incompativel("CRT=3 não admite tpRegimeIBSCBS=1 (regra C21a-20 da NT 2026.005).");
  }
}

export function validarRegimeNfse(operacao: OperacaoSimples, erros: ErroDetalhe[]): void {
  const opSimpNac = inteiro(operacao.opSimpNac);
  if (opSimpNac === null || opSimpNac < 1 || opSimpNac > 4) {
    erros.push(
      erroDetalhe(
        "OPSIMPNAC_INVALIDO",
        "#/opSimpNac",
        `A situação perante o Simples Nacional (opSimpNac) é obrigatória na NFS-e e deve ser 1, 2, 3 ou 4, recebido: '${operacao.opSimpNac ?? "null"}'.`,
      ),
    );
    return;
  }
  const campo = (
    valor: Txt,
    nome: string,
    codigo: CodigoVsn,
    regra: string,
    sufixoOptante: string,
  ): void => {
    if (informado(valor)) {
      const n = inteiro(valor);
      if (n === null || n < 1 || n > 3) {
        erros.push(
          erroDetalhe(codigo, `#/${nome}`, `O ${nome} deve ser 1, 2 ou 3, recebido: '${valor}'.`),
        );
      } else if (!NFSE_OPTANTES.has(opSimpNac)) {
        erros.push(
          erroDetalhe(
            codigo,
            `#/${nome}`,
            `O ${nome} não pode ser informado com opSimpNac=${opSimpNac} (não optante ou MEI)${sufixoOptante}.`,
          ),
        );
      }
    } else if (NFSE_OPTANTES.has(opSimpNac)) {
      erros.push(
        erroDetalhe(
          codigo,
          `#/${nome}`,
          `O ${nome} é obrigatório com opSimpNac=${opSimpNac} (${regra}).`,
        ),
      );
    }
  };
  campo(
    operacao.regApIBSCBSSN,
    "regApIBSCBSSN",
    "REGAPIBSCBSSN_INVALIDO",
    "regra 313 da NFS-e",
    "",
  );
  campo(
    operacao.regApTribSN,
    "regApTribSN",
    "REGAPTRIBSN_INVALIDO",
    "regra E0166 da NFS-e, estendida pela NT 009",
    " (regra E0162 da NFS-e)",
  );
}

export function descreverRegime(
  vocabulario: VocabularioRegime,
  crt: number | null,
  tpRegime: number | null,
  opSimpNac: number | null,
  regApIbsCbs: number | null,
): string {
  if (vocabulario === "NFSE") return `opSimpNac=${opSimpNac}, regApIBSCBSSN=${regApIbsCbs}`;
  return tpRegime === null ? `CRT=${crt}` : `CRT=${crt}, tpRegimeIBSCBS=${tpRegime}`;
}

export function motivoForaDoEscopo(
  vocabulario: VocabularioRegime,
  crt: number | null,
  tpRegime: number | null,
  opSimpNac: number | null,
  regApIbsCbs: number | null,
  data: Data,
): string {
  if (vocabulario === "NFSE") {
    if (opSimpNac === 1) return "prestador não optante pelo Simples Nacional (opSimpNac=1)";
    if (opSimpNac === 2)
      return "MEI (opSimpNac=2) está fora do cálculo do IBS e da CBS pelo Simples Nacional";
    return `não há enquadramento vigente na data '${data}' para opSimpNac=${opSimpNac} e regApIBSCBSSN=${regApIbsCbs}`;
  }
  if (crt === 4) return "MEI (CRT=4) está fora do Evento de Tributação do Simples Nacional";
  if (crt === 3 && tpRegime === null)
    return "CRT=3 sem tpRegimeIBSCBS=2 (regime normal puro) não é Simples Nacional";
  return `não há enquadramento vigente na data '${data}' para ${descreverRegime(vocabulario, crt, tpRegime, opSimpNac, regApIbsCbs)}`;
}

// ─── Linha de alíquotas ────────────────────────────────────────────────────

export function lerLinha(entrada: AliquotasEfetivas | null | undefined): Linha {
  if (!entrada) {
    throw new OperacaoSimplesRecusada([
      erroDetalhe(
        "ALIQUOTAS_EFETIVAS_AUSENTES",
        "#/aliquotasEfetivas",
        "A linha de alíquotas efetivas do contribuinte (aliquotasEfetivas) é obrigatória no cálculo não assistido quando o regime calcula tributos.",
      ),
    ]);
  }
  const erros: ErroDetalhe[] = [];
  const aliquota = (
    valor: Txt,
    caminho: string,
    codigo: "ALIQUOTA_CBS_INVALIDA" | "ALIQUOTA_IBS_INVALIDA",
  ): Aliq | null => {
    if (!informado(valor)) return null;
    const texto = valor.trim();
    if (FORMATO_ALIQUOTA.test(texto)) return { valor: decimal(texto), texto: textoIntegral(texto) };
    const negativo = texto.startsWith("-") && FORMATO_ALIQUOTA.test(texto.slice(1));
    erros.push(
      erroDetalhe(
        codigo,
        `#/aliquotasEfetivas/${caminho}`,
        negativo
          ? `O valor não pode ser negativo, recebido: '${valor}'.`
          : `O valor não é um número decimal válido, recebido: '${valor}'. Informe ${DESCRICAO_FORMATO_ALIQUOTA}.`,
      ),
    );
    return null;
  };
  const par = (p: ParAliquotasEntrada, caminho: string): Par => {
    const pCBSSN = aliquota(p.pCBSSN, `${caminho}/pCBSSN`, "ALIQUOTA_CBS_INVALIDA");
    const pIBSSN = aliquota(p.pIBSSN, `${caminho}/pIBSSN`, "ALIQUOTA_IBS_INVALIDA");
    return { pCBSSN, pIBSSN };
  };
  const unico = (a: ParAliquotasEntrada | null | undefined, caminho: string): AnexoLinha | null =>
    a ? { par: par(a, caminho), sem: null } : null;
  const comIss = (a: AnexoComIssEntrada | null | undefined, caminho: string): AnexoLinha | null => {
    if (!a) return null;
    const sem = a.semRedistribuicaoISS;
    const semInformado = !!sem && (informado(sem.pCBSSN) || informado(sem.pIBSSN));
    const com = par(a, caminho);
    return {
      par: com,
      sem: semInformado && sem ? par(sem, `${caminho}/semRedistribuicaoISS`) : null,
    };
  };
  const linha: Linha = {
    fatorR: entrada.fatorR ?? null,
    impedimentoSublimite: entrada.impedimentoSublimite === true,
    anexos: {
      I: unico(entrada.anexoI, "anexoI"),
      II: unico(entrada.anexoII, "anexoII"),
      III: comIss(entrada.anexoIII, "anexoIII"),
      IV: comIss(entrada.anexoIV, "anexoIV"),
      V: comIss(entrada.anexoV, "anexoV"),
    },
  };
  if (erros.length > 0) throw new OperacaoSimplesRecusada(erros);
  return linha;
}

export function avisosDaOperacao(
  vocabulario: VocabularioRegime,
  regime: RegimeApuracao,
  crt: number | null,
  tpRegime: number | null,
  opSimpNac: number | null,
  regApIbsCbs: number | null,
  regApTrib: number | null,
  linha: Linha,
): string[] {
  const avisos: string[] = [];
  if (regime.geraIbs === linha.impedimentoSublimite) {
    avisos.push(
      `Regime de apuração ${regime.codigo} (${descreverRegime(vocabulario, crt, tpRegime, opSimpNac, regApIbsCbs)}) diverge do indicador de impedimento por sublimite da linha de alíquotas (${linha.impedimentoSublimite})`,
    );
  }
  if (regApIbsCbs === 2 && regApTrib === 1) {
    avisos.push(
      "regApIBSCBSSN 2 (excesso de sublimite) com regApTribSN 1: incoerente — quem excede o sublimite tem o ISS fora do Simples Nacional",
    );
  }
  return avisos;
}
