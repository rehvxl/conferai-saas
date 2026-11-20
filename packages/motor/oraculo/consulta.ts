import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

type Linha = Record<string, string | number | null>;

const unicos = <T>(itens: T[], chave: (item: T) => string) => {
  const vistos = new Set<string>();
  return itens.filter((item) => {
    const id = chave(item);
    if (vistos.has(id)) return false;
    vistos.add(id);
    return true;
  });
};

const vig = (l: Linha, p: string) => ({
  inicioVigencia: String(l[`${p}_INICIO_VIGENCIA`]),
  fimVigencia: l[`${p}_FIM_VIGENCIA`] ? String(l[`${p}_FIM_VIGENCIA`]) : null,
});

export interface MetadadosVersaoOficial {
  versaoBanco: string;
  dataVersaoBanco: string;
  descricaoVersaoBanco: string;
  tagOrigem: string;
  commitOrigem: string;
}

export interface DadosConsulta {
  ncms: {
    codigo: string;
    descricao: string;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[];
  nbs: {
    codigo: string;
    descricao: string;
    lc116: string | null;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[];
  situacoesTributarias: {
    codigo: string;
    descricao: string;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[];
  classificacoesTributarias: {
    codigo: string;
    descricao: string;
    situacaoCodigo: string;
    tipoAliquota: string;
    fundamentacaoLegal: string;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[];
  vinculosNcmClassificacao: { ncm: string; classificacaoCodigo: string }[];
  vinculosNbsClassificacao: { nbs: string; classificacaoCodigo: string }[];
}

/** Lê versao.env fixado no oráculo (tag e commit da Receita). */
export const metadadosVersaoOficial = (): Omit<
  MetadadosVersaoOficial,
  "versaoBanco" | "dataVersaoBanco" | "descricaoVersaoBanco"
> => {
  const env = readFileSync(resolve(import.meta.dirname, "versao.env"), "utf8");
  const tag = env.match(/^RTC_TAG=(.+)$/m)?.[1]?.trim() ?? "";
  const commit = env.match(/^RTC_COMMIT=(.+)$/m)?.[1]?.trim() ?? "";
  return { tagOrigem: tag, commitOrigem: commit };
};

export function extrairDadosConsulta(caminhoDb: string): DadosConsulta & MetadadosVersaoOficial {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });
  const q = (sql: string) => db.prepare(sql).all() as Linha[];

  const [versao] = q(
    "select VRBD_VERSAO_BASE_DADO, VRBD_DATA, VRBD_DESCRICAO from VERSAO_BASE_DADO order by VRBD_ID desc limit 1",
  );
  const origem = metadadosVersaoOficial();

  const fundamentacaoPorClassificacao = new Map<number, string>();
  for (const l of q(
    `select c.FDCL_CLTR_ID, f.FDLG_TEXTO_CURTO
     from FUNDAMENTACAO_CLASSIFICACAO c
     join FUNDAMENTACAO_LEGAL f on f.FDLG_ID = c.FDCL_FDLG_ID`,
  )) {
    fundamentacaoPorClassificacao.set(Number(l.FDCL_CLTR_ID), String(l.FDLG_TEXTO_CURTO ?? ""));
  }

  const situacaoPorId = new Map<number, string>();
  for (const l of q("select SITR_ID, SITR_CD from SITUACAO_TRIBUTARIA")) {
    situacaoPorId.set(Number(l.SITR_ID), String(l.SITR_CD));
  }

  const classificacaoPorId = new Map<number, string>();
  for (const l of q("select CLTR_ID, CLTR_CD from CLASSIFICACAO_TRIBUTARIA")) {
    classificacaoPorId.set(Number(l.CLTR_ID), String(l.CLTR_CD));
  }

  const dados: DadosConsulta & MetadadosVersaoOficial = {
    ...origem,
    versaoBanco: String(versao?.VRBD_VERSAO_BASE_DADO ?? "desconhecida"),
    dataVersaoBanco: String(versao?.VRBD_DATA ?? "").slice(0, 10),
    descricaoVersaoBanco: String(versao?.VRBD_DESCRICAO ?? ""),
    ncms: q(
      "select NCM_CD, NCM_DESCRICAO, NCM_INICIO_VIGENCIA, NCM_FIM_VIGENCIA from NCM where length(NCM_CD) = 8",
    ).map((l) => ({
      codigo: String(l.NCM_CD),
      descricao: String(l.NCM_DESCRICAO),
      ...vig(l, "NCM"),
    })),
    nbs: q(
      "select NBS_CD, NBS_DESCRICAO, NBS_LC_116, NBS_INICIO_VIGENCIA, NBS_FIM_VIGENCIA from NBS where length(NBS_CD) = 9",
    ).map((l) => ({
      codigo: String(l.NBS_CD),
      descricao: String(l.NBS_DESCRICAO),
      lc116: l.NBS_LC_116 ? String(l.NBS_LC_116) : null,
      ...vig(l, "NBS"),
    })),
    situacoesTributarias: q(
      "select SITR_CD, SITR_DESCRICAO, SITR_INICIO_VIGENCIA, SITR_FIM_VIGENCIA from SITUACAO_TRIBUTARIA",
    ).map((l) => ({
      codigo: String(l.SITR_CD),
      descricao: String(l.SITR_DESCRICAO),
      ...vig(l, "SITR"),
    })),
    classificacoesTributarias: q(
      "select CLTR_ID, CLTR_CD, CLTR_DESCRICAO, CLTR_SITR_ID, CLTR_TIPO_ALIQUOTA, CLTR_INICIO_VIGENCIA, CLTR_FIM_VIGENCIA from CLASSIFICACAO_TRIBUTARIA",
    ).map((l) => {
      const id = Number(l.CLTR_ID);
      return {
        codigo: String(l.CLTR_CD),
        descricao: String(l.CLTR_DESCRICAO),
        situacaoCodigo: situacaoPorId.get(Number(l.CLTR_SITR_ID)) ?? "",
        tipoAliquota: String(l.CLTR_TIPO_ALIQUOTA),
        fundamentacaoLegal: fundamentacaoPorClassificacao.get(id) ?? "",
        ...vig(l, "CLTR"),
      };
    }),
    vinculosNcmClassificacao: unicos(
      q("select NCMA_NCM_CD, NCMA_CLTR_ID from NCM_APLICAVEL").flatMap((l) => {
        const codigo = classificacaoPorId.get(Number(l.NCMA_CLTR_ID));
        return codigo ? [{ ncm: String(l.NCMA_NCM_CD), classificacaoCodigo: codigo }] : [];
      }),
      (v) => `${v.ncm}:${v.classificacaoCodigo}`,
    ),
    vinculosNbsClassificacao: unicos(
      q("select NBSA_NBS_CD, NBSA_CLTR_ID from NBS_APLICAVEL").flatMap((l) => {
        const codigo = classificacaoPorId.get(Number(l.NBSA_CLTR_ID));
        return codigo ? [{ nbs: String(l.NBSA_NBS_CD), classificacaoCodigo: codigo }] : [];
      }),
      (v) => `${v.nbs}:${v.classificacaoCodigo}`,
    ),
  };

  db.close();
  return dados;
}
