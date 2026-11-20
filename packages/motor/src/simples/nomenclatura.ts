import { type Data, type Vigencia, vigenteEm } from "../tabelas.ts";
import type { CodigoVsn } from "./codigosVsn.ts";
import type { TabelasSimples } from "./tabelas.ts";

/** Recusa de NCM/NBS que o JAR traduz em um código VSN no item. */
export class ErroNomenclatura extends Error {
  constructor(
    readonly codigo: CodigoVsn,
    readonly campo: string | null,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Exceção do JAR sem tradução (vira `FALHA_TECNICA` com a mensagem dela). */
export class FalhaTecnicaNomenclatura extends Error {}

const vazio = (s: string | null | undefined): boolean => s === null || s === undefined || s === "";
const emBranco = (s: string | null | undefined): boolean =>
  s === null || s === undefined || s.trim() === "";

/** `SiglasDFeEnum` do JAR: chave normalizada e a sigla de exibição usada nas mensagens. */
const SIGLAS: Record<string, string> = {
  NFEABI: "NFe ABI",
  NFE: "NFe",
  NFCE: "NFCe",
  CTE: "CTe",
  CTEOS: "CTe OS",
  CTESIMPLIFICADO: "CT-e Simplificado",
  BPE: "BPe",
  BPETA: "BPe TA",
  BPETM: "BPe TM",
  NF3E: "NF3e",
  NFSE: "NFSe",
  NFSEVIA: "NFSe Via",
  NFCOM: "NFCom",
  DERE: "DERE",
  DIR: "DIR",
  DUIMP: "Duimp",
  NFAG: "NFAg",
  NFGAS: "NFGas",
};
const normalizarSigla = (s: string): string => s.toUpperCase().replace(/[\s\-_]/g, "");
const TRIO_RIGIDO = new Set(["NFE", "NFCE", "NFSE"]);

/** Validação estrutural do item (`ValidacaoNomenclaturaAdapter.validarNcmNbs`): formato e existência na data. */
export function validarEstrutural(
  ncm: string | null,
  nbs: string | null,
  data: Data,
  tabelas: TabelasSimples,
): void {
  if (!vazio(ncm) && !vazio(nbs)) {
    throw new ErroNomenclatura(
      "NCM_NBS_SIMULTANEOS",
      "ncm",
      "Não é permitido informar NCM e NBS simultaneamente para um item",
    );
  }
  if (!vazio(ncm) && !/^[0-9]{8}$/.test(ncm ?? "")) formatoInvalido("ncm");
  if (!vazio(nbs) && !/^[0-9]{9}$/.test(nbs ?? "")) formatoInvalido("nbs");
  if (!vazio(ncm) && !tabelas.ncmVigencias.some((n) => n.codigo === ncm && vigenteEm(n, data))) {
    throw new ErroNomenclatura(
      "NCM_NAO_ENCONTRADO",
      "ncm",
      `NCM de código ${ncm} não encontrada para a data ${data}`,
    );
  }
  if (!vazio(nbs) && !tabelas.nbsVigencias.some((n) => n.codigo === nbs && vigenteEm(n, data))) {
    throw new ErroNomenclatura(
      "NBS_NAO_ENCONTRADO",
      "nbs",
      `NBS de código ${nbs} não encontrada para a data ${data}`,
    );
  }
}

function formatoInvalido(campo: "ncm" | "nbs"): never {
  throw new ErroNomenclatura(
    "NOMENCLATURA_FORMATO_INVALIDO",
    campo,
    `O ${campo.toUpperCase()} deve conter exclusivamente ${campo === "ncm" ? 8 : 9} dígitos ASCII, sem espaços ou símbolos.`,
  );
}

/**
 * Crítica da nomenclatura contra a classificação e o documento (`ValidacaoNomenclaturaService.validar` no modo
 * PERMISSIVO). A estrutura (formato, existência, NCM e NBS juntos) já foi aceita.
 */
export function validarPorClassificacao(
  ncm: string | null,
  nbs: string | null,
  data: Data,
  siglaDfe: string | null,
  classificacao: { id: number; codigo: string },
  tabelas: TabelasSimples,
): void {
  if (siglaDfe === null) {
    throw new FalhaTecnicaNomenclatura(
      "Sigla TIPO_DFE ausente para o documento habilitado na data",
    );
  }
  const chave = normalizarSigla(siglaDfe);
  const exibicao = SIGLAS[chave];
  if (exibicao === undefined) throw new FalhaTecnicaNomenclatura(`Sigla DFe inválida: ${siglaDfe}`);
  const { id, codigo } = classificacao;
  const resultado = determinarNomenclatura(chave, id, codigo, data, tabelas);
  const critica = new Critica(id, codigo, data, tabelas);

  const exigirNcm = (): void => {
    if (!emBranco(nbs)) throw incompativel("NBS", codigo, exibicao);
    if ((ncm ?? "").length !== 8)
      throw new ErroNomenclatura("NCM_INCOMPLETO", "ncm", "NCM completo não informado");
    critica.ncm(ncm ?? "");
  };
  const exigirNbs = (): void => {
    if (!emBranco(ncm)) throw incompativel("NCM", codigo, exibicao);
    if ((nbs ?? "").length !== 9)
      throw new ErroNomenclatura("NBS_INCOMPLETO", "nbs", "NBS completo não informado");
    critica.nbs(nbs ?? "");
  };

  switch (resultado) {
    case "NCM":
    case "EXCECAO_NCM":
      exigirNcm();
      return;
    case "NBS":
    case "EXCECAO_NBS":
      exigirNbs();
      return;
    case "MISTO": {
      if (!emBranco(ncm)) {
        if ((ncm ?? "").length !== 8)
          throw new ErroNomenclatura("NCM_INCOMPLETO", "ncm", "NCM completo não informado");
        critica.ncm(ncm ?? "");
        return;
      }
      if (!emBranco(nbs)) {
        if ((nbs ?? "").length !== 9)
          throw new ErroNomenclatura("NBS_INCOMPLETO", "nbs", "NBS completo não informado");
        critica.nbs(nbs ?? "");
        return;
      }
      throw new ErroNomenclatura(
        "NOMENCLATURA_OBRIGATORIA",
        null,
        `A Classificação Tributária de código ${codigo} exige NCM ou NBS completo para o tipo de documento ${exibicao}`,
      );
    }
    case "SEM": {
      const temNcm = !emBranco(ncm);
      const temNbs = !emBranco(nbs);
      if (!temNcm && !temNbs) return;
      if (TRIO_RIGIDO.has(chave)) {
        if (chave === "NFSE") {
          if (temNcm) throw incompativel("NCM", codigo, exibicao);
        } else if (temNbs) {
          throw incompativel("NBS", codigo, exibicao);
        }
        return;
      }
      // Fora do trio o modo permissivo não bloqueia: critica o valor só se a classificação tem anexo.
      if (temNcm) critica.ncmAplicavel(ncm ?? "");
      else critica.nbsAplicavel(nbs ?? "");
    }
  }
}

function incompativel(
  nomenclatura: "NCM" | "NBS",
  codigo: string,
  sigla: string,
): ErroNomenclatura {
  return new ErroNomenclatura(
    "NOMENCLATURA_INCOMPATIVEL",
    // O campo do erro é o que o item informou (ncm, senão nbs), não o que foi recusado: quem traduz decide.
    null,
    `${nomenclatura} não permitida para a Classificação Tributária de código ${codigo} no tipo de documento ${sigla}`,
  );
}

type Resultado = "NCM" | "NBS" | "MISTO" | "EXCECAO_NCM" | "EXCECAO_NBS" | "SEM";

/** `NomenclaturaService.determinarNomenclatura`. */
function determinarNomenclatura(
  chave: string,
  idClassificacao: number,
  codigo: string,
  data: Data,
  t: TabelasSimples,
): Resultado {
  // `buscarClassificacaoTributariaCbsIbs` do JAR exige exatamente uma linha com todas as vigências.
  const linhas = t.classificacoes
    .filter((c) => c.codigo === codigo && vigenteEm(c, data))
    .flatMap((c) =>
      t.situacoes
        .filter((s) => s.id === c.situacaoId && vigenteEm(s, data))
        .flatMap((s) =>
          t.tributosSituacoes
            .filter((ts) => ts.situacaoId === s.id && ts.tributoId === 2 && vigenteEm(ts, data))
            .flatMap(() =>
              t.tributos.filter((tb) => tb.id === 2 && vigenteEm(tb, data)).map(() => c),
            ),
        ),
    );
  if (linhas.length === 0) {
    throw new FalhaTecnicaNomenclatura(
      `Classificação tributária não encontrada para código ${codigo} e data ${data} (CBS e IBS)`,
    );
  }
  if (linhas.length > 1) {
    throw new FalhaTecnicaNomenclatura(
      `Incorrect result size: expected 1, actual ${linhas.length}`,
    );
  }
  const compativel = t.tiposDfeClassificacao
    .filter((v) => v.classificacaoId === idClassificacao && vigenteEm(v, data))
    .some((v) => {
      const tipo = t.tiposDfe.find((d) => d.id === v.tipoDfeId);
      return tipo !== undefined && normalizarSigla(tipo.sigla) === chave;
    });
  if (!compativel) return "SEM";
  const ncmAplicavel = t.ncmAplicavel.some(
    (n) => n.classificacaoId === idClassificacao && vigenteEm(n, data),
  );
  const nbsAplicavel = t.nbsAplicavel.some(
    (n) => n.classificacaoId === idClassificacao && vigenteEm(n, data),
  );
  if (codigo === "200038") {
    if (chave === "NFE" || chave === "NFCE") return "EXCECAO_NCM";
    return chave === "NFSE" ? "EXCECAO_NBS" : "SEM";
  }
  if (chave === "NFE" || chave === "NFCE") return ncmAplicavel ? "NCM" : "SEM";
  if (chave === "NFSE") {
    if (ncmAplicavel && nbsAplicavel) return "MISTO";
    if (ncmAplicavel) return "NCM";
    return nbsAplicavel ? "NBS" : "SEM";
  }
  return "SEM";
}

type Linha = Vigencia & { id: number; classificacaoId: number; codigo: string };
type Excecao = Vigencia & { codigo: string; linhaId: number };

/** `NcmAplicavelService` e `NbsAplicavelService`: crítica do código contra o anexo da classificação. */
class Critica {
  constructor(
    private readonly id: number,
    private readonly codigo: string,
    private readonly data: Data,
    private readonly t: TabelasSimples,
  ) {}

  ncm(ncm: string): void {
    this.criticar(
      "NCM",
      ncm,
      this.t.ncmAplicavel.map((n) => ({ ...n, codigo: n.ncm })),
      this.t.excecoesNcmAplicavel.map((e) => ({ ...e, codigo: e.ncm, linhaId: e.ncmAplicavelId })),
    );
  }

  nbs(nbs: string): void {
    this.criticar(
      "NBS",
      nbs,
      this.t.nbsAplicavel.map((n) => ({ ...n, codigo: n.nbs })),
      this.t.excecoesNbsAplicavel.map((e) => ({ ...e, codigo: e.nbs, linhaId: e.nbsAplicavelId })),
    );
  }

  /** `validarNcmAplicavel` (modo permissivo): com anexo exige o código completo e o critica. */
  ncmAplicavel(ncm: string): void {
    const tem = this.t.ncmAplicavel.some(
      (n) => n.classificacaoId === this.id && vigenteEm(n, this.data),
    );
    if (tem && ncm.length !== 8)
      throw new ErroNomenclatura("NCM_INCOMPLETO", "ncm", "NCM completo não informado");
    if (ncm.length === 8) this.ncm(ncm);
  }

  nbsAplicavel(nbs: string): void {
    const tem = this.t.nbsAplicavel.some(
      (n) => n.classificacaoId === this.id && vigenteEm(n, this.data),
    );
    if (tem && nbs.length !== 9)
      throw new ErroNomenclatura("NBS_INCOMPLETO", "nbs", "NBS completo não informado");
    if (nbs.length === 9) this.nbs(nbs);
  }

  private criticar(tipo: "NCM" | "NBS", valor: string, linhas: Linha[], excecoes: Excecao[]): void {
    const { id, data } = this;
    const cobre = (prefixo: string): boolean => valor.startsWith(prefixo);
    const daClassificacao = linhas.filter((l) => l.classificacaoId === id);
    if (!daClassificacao.some((l) => vigenteEm(l, data))) return; // classificação sem anexo: aceita sem crítica
    const recusar = (): never => {
      throw new ErroNomenclatura(
        tipo === "NCM" ? "NCM_NAO_APLICAVEL" : "NBS_NAO_APLICAVEL",
        tipo === "NCM" ? "ncm" : "nbs",
        `${tipo} de código ${valor} não vinculada à Classificação Tributária de código ${this.codigo} (CBS e IBS)`,
      );
    };
    const vigentes = daClassificacao.filter((l) => vigenteEm(l, data) && cobre(l.codigo));
    if (vigentes.length === 0) recusar();
    // `temExcecao`: a exceção vigente cobre o código e o vínculo pai também (sem exigir a vigência do pai).
    const temExcecao = excecoes.some(
      (e) =>
        vigenteEm(e, data) &&
        cobre(e.codigo) &&
        daClassificacao.some((l) => l.id === e.linhaId && cobre(l.codigo)),
    );
    // `temSemExcecao`: vínculo vigente sem exceção alguma, ou com alguma exceção fora da vigência.
    const semExcecao = vigentes.some((l) => {
      const delas = excecoes.filter((e) => e.linhaId === l.id);
      return delas.length === 0 || delas.some((e) => !vigenteEm(e, data));
    });
    if (temExcecao && !semExcecao) recusar();
  }
}
