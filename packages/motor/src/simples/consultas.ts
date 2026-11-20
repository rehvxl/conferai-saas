import { type Data, vigenteEm } from "../tabelas.ts";
import type {
  Atividade,
  RegimeApuracao,
  TabelasSimples,
  TipoDfe,
  TipoReceitaBruta,
  VocabularioRegime,
} from "./tabelas.ts";
import { maisRecentePrimeiro } from "./util.ts";

/** Consultas às tabelas, uma por repositório do JAR (mesmos filtros de vigência e mesma ordem). */

export type TipoDfeCalculo = TabelasSimples["tiposDfeCalculo"][number];
export type Classificacao = TabelasSimples["classificacoes"][number];

const tipoVigente = (t: TabelasSimples, id: number, data: Data): TipoDfe | undefined =>
  t.tiposDfe.find((d) => d.id === id && vigenteEm(d, data));

/** `TipoDfeCalculoSimplesRepository.buscarVigentes`. */
export function tiposDfeCalculo(t: TabelasSimples, tpDoc: number, data: Data): TipoDfeCalculo[] {
  return maisRecentePrimeiro(
    t.tiposDfeCalculo.filter(
      (c) =>
        vigenteEm(c, data) &&
        t.tiposDfe.some((d) => d.id === c.tipoDfeId && d.tipo === tpDoc && vigenteEm(d, data)),
    ),
  );
}

/** `contarSemTratamentoCalculadoraVigentes > 0`. */
export const tpDocSemTratamentoCalculadora = (
  t: TabelasSimples,
  tpDoc: number,
  data: Data,
): boolean =>
  t.tiposDfe.some((d) => d.tipo === tpDoc && !d.possuiTratamentoCalculadora && vigenteEm(d, data));

export const siglaVigente = (t: TabelasSimples, tipoDfeId: number, data: Data): string | null =>
  tipoVigente(t, tipoDfeId, data)?.sigla ?? null;

export const permiteNcmZero = (t: TabelasSimples, tipoDfeId: number, data: Data): boolean =>
  tipoVigente(t, tipoDfeId, data)?.permiteNcmZero ?? false;

/** `EnquadramentoRegimeSimplesRepository.buscarEnquadramentosVigentes`: coluna nula só casa com parâmetro nulo. */
export function regimeApuracao(
  t: TabelasSimples,
  vocabulario: VocabularioRegime,
  crt: number | null,
  tpRegimeIbsCbs: number | null,
  opSimpNac: number | null,
  regApIbsCbsSn: number | null,
  data: Data,
): RegimeApuracao | undefined {
  const candidatos = t.enquadramentos
    .filter(
      (e) =>
        e.vocabulario === vocabulario &&
        e.crt === crt &&
        e.tpRegimeIbsCbs === tpRegimeIbsCbs &&
        e.opSimpNac === opSimpNac &&
        e.regApIbsCbsSn === regApIbsCbsSn &&
        vigenteEm(e, data),
    )
    .flatMap((e) =>
      t.regimes.filter((r) => r.id === e.regimeId && vigenteEm(r, data)).map((r) => ({ e, r })),
    )
    .sort(
      (a, b) =>
        b.e.inicioVigencia.localeCompare(a.e.inicioVigencia) ||
        b.r.inicioVigencia.localeCompare(a.r.inicioVigencia),
    );
  return candidatos[0]?.r;
}

export const fatorTransicaoCompraGov = (t: TabelasSimples, data: Data): string | undefined =>
  maisRecentePrimeiro(t.transicoesCompraGov.filter((v) => vigenteEm(v, data)))[0]?.fator;

/** `AtividadeSimplesCalculoRepository.buscarVigentesPorCAtivSN`, o primeiro. */
export const atividadeVigente = (
  t: TabelasSimples,
  cAtivSN: string,
  data: Data,
): Atividade | undefined =>
  maisRecentePrimeiro(t.atividades.filter((a) => a.cAtivSN === cAtivSN && vigenteEm(a, data)))[0];

/** Tipos de documento (`TPDF_TIPO`) com vínculo vigente com a atividade (a whitelist de admissibilidade). */
export function tpDocsDaAtividade(t: TabelasSimples, atividadeId: number, data: Data): number[] {
  return t.tiposDfeAtividade
    .filter((v) => v.atividadeId === atividadeId && vigenteEm(v, data))
    .flatMap((v) => {
      const d = tipoVigente(t, v.tipoDfeId, data);
      return d ? [d.tipo] : [];
    });
}

const doGrupoCbs = (t: TabelasSimples, c: Classificacao): boolean =>
  t.tributosSituacoes.some((s) => s.situacaoId === c.situacaoId && s.tributoId === 2);

/** `ClassificacaoTributariaSimplesRepository.buscarVigentes`: cClassTrib do grupo da CBS, o mais recente primeiro. */
export const classificacoesVigentes = (
  t: TabelasSimples,
  codigo: string,
  data: Data,
): Classificacao[] =>
  maisRecentePrimeiro(
    t.classificacoes.filter((c) => c.codigo === codigo && vigenteEm(c, data) && doGrupoCbs(t, c)),
  );

/** `contarVinculosComTpDoc > 0`: a classificação é admissível no documento (não exige a vigência dela). */
export const classificacaoAdmitidaNoDocumento = (
  t: TabelasSimples,
  codigo: string,
  tpDoc: number,
  data: Data,
): boolean =>
  t.tiposDfeClassificacao.some(
    (v) =>
      vigenteEm(v, data) &&
      tipoVigente(t, v.tipoDfeId, data)?.tipo === tpDoc &&
      t.classificacoes.some(
        (c) => c.id === v.classificacaoId && c.codigo === codigo && doGrupoCbs(t, c),
      ),
  );

/** `contarTratamentosNaoImplementados > 0`: tratamento com ajuste vigente (VSN-027). */
export const classificacaoNaoImplementada = (
  t: TabelasSimples,
  codigo: string,
  data: Data,
): boolean =>
  t.tratamentosClassificacoes.some(
    (v) =>
      vigenteEm(v, data) &&
      t.tratamentos.some(
        (tt) => tt.id === v.tratamentoId && tt.possuiAjuste && vigenteEm(tt, data),
      ) &&
      t.classificacoes.some(
        (c) =>
          c.id === v.classificacaoId &&
          c.codigo === codigo &&
          vigenteEm(c, data) &&
          doGrupoCbs(t, c),
      ),
  );

/** `buscarTipoReceitaBruta`: sem vocabulário só a linha padrão; com ele, a do documento antes da padrão. */
export function tipoReceitaBruta(
  t: TabelasSimples,
  tpRBSN: number,
  vocabulario: VocabularioRegime | null,
  data: Data,
): TipoReceitaBruta | undefined {
  const linhas = t.tiposReceitaBruta.filter(
    (r) =>
      r.codigo === tpRBSN &&
      vigenteEm(r, data) &&
      (vocabulario === null
        ? r.vocabulario === null
        : r.vocabulario === vocabulario || r.vocabulario === null),
  );
  return [...maisRecentePrimeiro(linhas)].sort(
    (a, b) => Number(a.vocabulario === null) - Number(b.vocabulario === null),
  )[0];
}
