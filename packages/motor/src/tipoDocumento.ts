import { EntradaRecusada } from "./erros.ts";
import { type Data, type TabelasCbsIbs, vigenteEm } from "./tabelas.ts";

/**
 * Siglas de `SiglasDFeEnum` do JAR: a chave é o nome normalizado e o texto é o que vai na mensagem.
 * A normalização tira caixa, espaço, hífen e sublinhado, como `normalizarSigla`.
 */
const SIGLAS_DFE: readonly (readonly [string, string])[] = [
  ["NFEABI", "NFe ABI"],
  ["NFE", "NFe"],
  ["NFCE", "NFCe"],
  ["CTE", "CTe"],
  ["CTEOS", "CTe OS"],
  ["CTESIMPLIFICADO", "CT-e Simplificado"],
  ["BPE", "BPe"],
  ["BPETA", "BPe TA"],
  ["BPETM", "BPe TM"],
  ["NF3E", "NF3e"],
  ["NFSE", "NFSe"],
  ["NFSEVIA", "NFSe Via"],
  ["NFCOM", "NFCom"],
  ["DERE", "DERE"],
  ["DIR", "DIR"],
  ["DUIMP", "Duimp"],
  ["NFAG", "NFAg"],
  ["NFGAS", "NFGas"],
];

const NCM_APLICAVEL = new Set(["NFSE", "NFE", "NFCE"]);
const NBS_APLICAVEL = new Set(["NFSE"]);
const IMPOSTO_SELETIVO_APLICAVEL = new Set(["NFE", "NFCE"]);
const TRIO_RIGIDO = new Set(["NFE", "NFCE", "NFSE"]);
/** Anexo misto em que NF-e/NFC-e só aceitam NCM e NFS-e só aceita NBS (Anexo IX). */
const EXCECAO_CLASSIFICACOES = new Set(["200038", "515001"]);

type ResultadoNomenclatura = "SEM" | "NCM" | "NBS" | "MISTO" | "EXCECAO_NCM" | "EXCECAO_NBS";

export interface TipoDfeResolvido {
  id: number;
  tipo: number;
  /** Sigla gravada em `TIPO_DFE`, a que `TipoDfeNaoTratadoException` publica. */
  sigla: string;
  /** Nome do enum (`NFE`, `NFSE`…), depois que a sigla do banco foi reconhecida. */
  chave: string;
  /** Texto do enum (`NFe`, `NFSe`…), o que a mensagem de nomenclatura publica. */
  siglaMensagem: string;
  permiteNcmZero: boolean;
}

function recusar(code: string, message: string): never {
  throw new EntradaRecusada(code, message, 422);
}

export function normalizarSigla(sigla: string): string {
  return sigla.toUpperCase().replace(/[\s\-_]/g, "");
}

function reconhecerSigla(siglaDb: string): { chave: string; siglaMensagem: string } {
  const chave = normalizarSigla(siglaDb);
  const found = SIGLAS_DFE.find(([nome]) => nome === chave);
  if (!found) recusar("SIGLA_DFE_INVALIDA", `Sigla DFe inválida: ${siglaDb}`);
  return { chave: found[0], siglaMensagem: found[1] };
}

/**
 * Resolve `tpDoc` como `TipoDfeService.buscarPorTipo`, antes de processar o item.
 * Sem `tpDoc`, ou sem a tabela (testes sintéticos), não há crítica de documento.
 */
export function resolverTipoDfe(
  tpDoc: number | undefined,
  data: Data,
  tabelas: TabelasCbsIbs,
): TipoDfeResolvido | null {
  if (tpDoc === undefined || !tabelas.tiposDfe) return null;
  const tipo = tabelas.tiposDfe.find((t) => t.tipo === tpDoc && vigenteEm(t, data));
  if (!tipo) {
    recusar(
      "TIPO_DFE_NAO_ENCONTRADO",
      `Tipo de documento fiscal (tpDoc) de código ${tpDoc} não encontrado ou fora de vigência na data ${data}`,
    );
  }
  if (!tipo.possuiTratamento) {
    recusar(
      "TIPO_DFE_NAO_TRATADO",
      `Tipo de documento fiscal (tpDoc) de código ${tpDoc} (${tipo.sigla}) não possui tratamento implementado na calculadora`,
    );
  }
  const reconhecida = reconhecerSigla(tipo.sigla);
  return {
    id: tipo.id,
    tipo: tipo.tipo,
    sigla: tipo.sigla,
    chave: reconhecida.chave,
    siglaMensagem: reconhecida.siglaMensagem,
    permiteNcmZero: tipo.permiteNcmZero,
  };
}

/** `ItemOperacaoInput.ajustarNcm`: NCM "00" ou "00000000" sai quando o documento permite. */
export function ncmAnuladoPorDocumento(
  ncm: string | undefined,
  tipo: TipoDfeResolvido | null,
): string | undefined {
  if (!tipo?.permiteNcmZero) return ncm;
  if (ncm === "00" || ncm === "00000000") return undefined;
  return ncm;
}

/** Vínculo vigente em `TIPO_DFE_CLASSIFICACAO`, como `TipoDfeClassificacaoService.validarVinculo`. */
export function validarVinculoClassificacao(
  tipo: TipoDfeResolvido | null,
  classificacao: { id: number; codigo: string },
  data: Data,
  tabelas: TabelasCbsIbs,
): void {
  if (!tipo) return;
  const vinculado = (tabelas.tiposDfeClassificacao ?? []).some(
    (v) => v.classificacaoId === classificacao.id && v.tipoDfeId === tipo.id && vigenteEm(v, data),
  );
  if (!vinculado) {
    recusar(
      "CLASSIFICACAO_NAO_VINCULADA_TIPO_DFE",
      `Classificação Tributária de código ${classificacao.codigo} não vinculada ao tipo de documento fiscal (tpDoc) ${tipo.tipo} (CBS e IBS)`,
    );
  }
}

export function documentoAdmiteImpostoSeletivo(tipo: TipoDfeResolvido): boolean {
  return IMPOSTO_SELETIVO_APLICAVEL.has(tipo.chave);
}

function temAnexo(
  linhas: readonly {
    classificacaoId: number;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[],
  classificacaoId: number,
  data: Data,
): boolean {
  return linhas.some((l) => l.classificacaoId === classificacaoId && vigenteEm(l, data));
}

function siglaCompativel(
  chave: string,
  classificacaoId: number,
  data: Data,
  tabelas: TabelasCbsIbs,
): boolean {
  const tipos = tabelas.tiposDfe ?? [];
  return (tabelas.tiposDfeClassificacao ?? []).some((v) => {
    if (v.classificacaoId !== classificacaoId || !vigenteEm(v, data)) return false;
    const tipo = tipos.find((t) => t.id === v.tipoDfeId);
    return tipo !== undefined && normalizarSigla(tipo.sigla) === chave;
  });
}

/** `NomenclaturaService.determinarNomenclatura`, já com a sigla reconhecida. */
function determinarNomenclatura(
  tipo: TipoDfeResolvido,
  codigo: string,
  classificacaoId: number,
  data: Data,
  tabelas: TabelasCbsIbs,
): ResultadoNomenclatura {
  if (!siglaCompativel(tipo.chave, classificacaoId, data, tabelas)) return "SEM";
  if (EXCECAO_CLASSIFICACOES.has(codigo)) {
    if (tipo.chave === "NFE" || tipo.chave === "NFCE") return "EXCECAO_NCM";
    if (tipo.chave === "NFSE") return "EXCECAO_NBS";
    return "SEM";
  }
  const ncm = temAnexo(tabelas.ncmAplicavel ?? [], classificacaoId, data);
  const nbs = temAnexo(tabelas.nbsAplicavel ?? [], classificacaoId, data);
  if (NCM_APLICAVEL.has(tipo.chave) && !NBS_APLICAVEL.has(tipo.chave)) {
    return ncm ? "NCM" : "SEM";
  }
  if (NBS_APLICAVEL.has(tipo.chave)) {
    if (ncm && nbs) return "MISTO";
    if (ncm) return "NCM";
    if (nbs) return "NBS";
    return "SEM";
  }
  return "SEM";
}

const emBranco = (s: string | undefined): boolean => s === undefined || s.trim() === "";

/**
 * Nomenclatura dirigida pelo documento, como `ValidacaoNomenclaturaService` no modo PERMISSIVO
 * (o call site do JAR). Substitui a crítica genérica de anexo quando há `tpDoc`.
 */
export function validarNomenclaturaDirigida(
  tipo: TipoDfeResolvido,
  classificacao: { id: number; codigo: string },
  ncm: string | undefined,
  nbs: string | undefined,
  data: Data,
  tabelas: TabelasCbsIbs,
  criticar: {
    ncm: (codigo: string | undefined) => void;
    nbs: (codigo: string | undefined) => void;
  },
): void {
  const resultado = determinarNomenclatura(
    tipo,
    classificacao.codigo,
    classificacao.id,
    data,
    tabelas,
  );
  const sigla = tipo.siglaMensagem;
  const codigo = classificacao.codigo;
  if (resultado === "NCM" || resultado === "EXCECAO_NCM") {
    if (!emBranco(nbs)) {
      recusar(
        "NOMENCLATURA_INCOMPATIVEL_TIPO_DFE",
        `NBS não permitida para a Classificação Tributária de código ${codigo} no tipo de documento ${sigla}`,
      );
    }
    if ((ncm ?? "").length !== 8)
      recusar("NCM_COMPLETO_NAO_INFORMADO", "NCM completo não informado");
    criticar.ncm(ncm);
    return;
  }
  if (resultado === "NBS" || resultado === "EXCECAO_NBS") {
    if (!emBranco(ncm)) {
      recusar(
        "NOMENCLATURA_INCOMPATIVEL_TIPO_DFE",
        `NCM não permitida para a Classificação Tributária de código ${codigo} no tipo de documento ${sigla}`,
      );
    }
    if ((nbs ?? "").length !== 9)
      recusar("NBS_COMPLETO_NAO_INFORMADO", "NBS completo não informado");
    criticar.nbs(nbs);
    return;
  }
  if (resultado === "MISTO") {
    if (!emBranco(ncm)) {
      if ((ncm ?? "").length !== 8)
        recusar("NCM_COMPLETO_NAO_INFORMADO", "NCM completo não informado");
      criticar.ncm(ncm);
    } else if (!emBranco(nbs)) {
      if ((nbs ?? "").length !== 9)
        recusar("NBS_COMPLETO_NAO_INFORMADO", "NBS completo não informado");
      criticar.nbs(nbs);
    } else {
      recusar(
        "NOMENCLATURA_OBRIGATORIA_NAO_INFORMADA",
        `A Classificação Tributária de código ${codigo} exige NCM ou NBS completo para o tipo de documento ${sigla}`,
      );
    }
    return;
  }
  if (emBranco(ncm) && emBranco(nbs)) return;
  if (TRIO_RIGIDO.has(tipo.chave)) {
    if (tipo.chave === "NFSE" && !emBranco(ncm)) {
      recusar(
        "NOMENCLATURA_INCOMPATIVEL_TIPO_DFE",
        `NCM não permitida para a Classificação Tributária de código ${codigo} no tipo de documento ${sigla}`,
      );
    }
    if (tipo.chave !== "NFSE" && !emBranco(nbs)) {
      recusar(
        "NOMENCLATURA_INCOMPATIVEL_TIPO_DFE",
        `NBS não permitida para a Classificação Tributária de código ${codigo} no tipo de documento ${sigla}`,
      );
    }
    return;
  }
  if (!emBranco(ncm)) criticar.ncm(ncm);
  else criticar.nbs(nbs);
}
