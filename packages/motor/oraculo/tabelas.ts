import { DatabaseSync } from "node:sqlite";
import type { TabelasCbsIbs, Vigencia } from "../src/index.ts";

export interface TabelasExtraidas extends TabelasCbsIbs {
  /** Última linha de VERSAO_BASE_DADO do banco oficial (ex.: V0073). */
  versaoBanco: string;
}

type Linha = Record<string, string | number | null>;

/**
 * Lê o banco SQLite que o Flyway gera dos scripts SQL do repositório oficial (no commit fixado em
 * versao.env) e devolve só o recorte que o motor usa. Falha se uma premissa do port deixar de valer.
 */
export function extrairTabelas(caminhoDb: string): TabelasExtraidas {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });
  const q = (sql: string) => db.prepare(sql).all() as Linha[];
  const vig = (l: Linha, p: string): Vigencia => ({
    inicioVigencia: String(l[`${p}_INICIO_VIGENCIA`]),
    fimVigencia: l[`${p}_FIM_VIGENCIA`] ? String(l[`${p}_FIM_VIGENCIA`]) : null,
  });
  const texto = (v: string | number | null | undefined) =>
    v === null || v === undefined || v === "" ? null : String(v);

  // O port só usa a alíquota de referência (ADR 0001 e README do pacote). Se a Receita popular a
  // alíquota padrão por UF/município, o motor precisa ser estendido antes de seguir.
  const [padrao] = q("select count(*) n from ALIQUOTA_PADRAO");
  if (Number(padrao?.n) !== 0) {
    throw new Error(
      "ALIQUOTA_PADRAO deixou de ser vazia: portar a alíquota padrão antes de atualizar o oráculo.",
    );
  }

  // O motor busca a alíquota fixa/setorial só por classificação. Se a Receita popular a de serviços
  // por NBS, a busca por NBS (que vem antes) precisa ser portada antes de seguir.
  const [servico] = q("select count(*) n from ALIQUOTA_AD_VALOREM_SERVICO");
  if (Number(servico?.n) !== 0) {
    throw new Error(
      "ALIQUOTA_AD_VALOREM_SERVICO deixou de ser vazia: portar a busca por NBS antes de atualizar o oráculo.",
    );
  }
  // O Imposto Seletivo de serviço (NBS) usa as mesmas tabelas e as de ad rem. Vazias: a busca por NBS não está portada.
  for (const nome of [
    "ALIQUOTA_AD_REM_SERVICO",
    "EXCECAO_AD_VALOREM_SERVICO",
    "EXCECAO_AD_REM_SERVICO",
  ]) {
    const [linha] = q(`select count(*) n from ${nome}`);
    if (Number(linha?.n) !== 0) {
      throw new Error(
        `${nome} deixou de ser vazia: portar a busca por NBS antes de atualizar o oráculo.`,
      );
    }
  }

  const [versao] = q(
    "select VRBD_VERSAO_BASE_DADO from VERSAO_BASE_DADO order by VRBD_ID desc limit 1",
  );
  const tabelas: TabelasExtraidas = {
    versaoBanco: String(versao ? Object.values(versao)[0] : "desconhecida"),
    tributos: q("select * from TRIBUTO").map((l) => ({ id: Number(l.TBTO_ID), ...vig(l, "TBTO") })),
    situacoes: q("select * from SITUACAO_TRIBUTARIA").map((l) => ({
      id: Number(l.SITR_ID),
      codigo: String(l.SITR_CD),
      inGrupoIbsCbs: l.SITR_IND_GIBSCBS === 1,
      inGrupoReducao: l.SITR_IND_GRED === 1,
      ...vig(l, "SITR"),
    })),
    tributosSituacoes: q("select * from TRIBUTO_SITUACAO_TRIBUTARIA").map((l) => ({
      situacaoId: Number(l.TRST_SITR_ID),
      tributoId: Number(l.TRST_TBTO_ID),
      ...vig(l, "TRST"),
    })),
    classificacoes: q("select * from CLASSIFICACAO_TRIBUTARIA").map((l) => ({
      id: Number(l.CLTR_ID),
      codigo: String(l.CLTR_CD),
      situacaoId: Number(l.CLTR_SITR_ID),
      tipoAliquota: String(l.CLTR_TIPO_ALIQUOTA),
      inGrupoMonofasiaPadrao: l.CLTR_IND_GMONOPADRAO === 1,
      inGrupoMonofasiaReten: l.CLTR_IND_GMONORETEN === 1,
      inGrupoMonofasiaRet: l.CLTR_IND_GMONORET === 1,
      inGrupoMonofasiaDiferimento: l.CLTR_IND_GMONODIF === 1,
      ...vig(l, "CLTR"),
    })),
    tratamentosClassificacoes: q("select * from TRATAMENTO_CLASSIFICACAO").map((l) => ({
      classificacaoId: Number(l.TRCL_CLTR_ID),
      tratamentoId: Number(l.TRCL_TRTR_ID),
      ...vig(l, "TRCL"),
    })),
    tratamentos: q("select * from TRATAMENTO_TRIBUTARIO").map((l) => ({
      id: Number(l.TRTR_ID),
      expressaoAliquota: texto(l.TRTR_EXPRESSAO_ALIQUOTA),
      expressaoAliquotaEfetiva: texto(l.TRTR_EXPRESSAO_ALIQUOTA_EFETIVA),
      expressaoBaseCalculo: String(l.TRTR_EXPRESSAO_BASE_CALCULO),
      expressaoTributoCalculado: String(l.TRTR_EXPRESSAO_TRIBUTO_CALCULADO),
      expressaoTributoDevido: texto(l.TRTR_EXPRESSAO_TRIBUTO_DEVIDO),
      expressaoPercentualDiferimento: texto(l.TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO),
      expressaoValorDiferimento: texto(l.TRTR_EXPRESSAO_VALOR_DIFERIMENTO),
      exigeGrupoDesoneracao: l.TRTR_IN_EXIGE_GRUPO_DESONERACAO === 1,
      incompativelComSuspensao: l.TRTR_IN_INCOMPATIVEL_COM_SUSPENSAO === 1,
      possuiPercentualReducao: l.TRTR_IN_POSSUI_PERCENTUAL_REDUCAO === 1,
      possuiAjuste: l.TRTR_IN_POSSUI_AJUSTE === 1,
      possuiMonofasia: l.TRTR_IN_POSSUI_MONOFASIA === 1,
    })),
    percentuaisReducao: q("select * from PERCENTUAL_REDUCAO").map((l) => ({
      classificacaoId: Number(l.PERE_CLTR_ID),
      tributoId: Number(l.PERE_TBTO_ID),
      valor: String(l.PERE_VALOR),
      ...vig(l, "PERE"),
    })),
    aliquotasReferencia: q("select * from ALIQUOTA_REFERENCIA").map((l) => ({
      tributoId: Number(l.ALRE_TBTO_ID),
      valor: String(l.ALRE_VALOR),
      ...vig(l, "ALRE"),
    })),
    aliquotasAdValorem: q("select * from ALIQUOTA_AD_VALOREM where AADV_CLTR_ID is not null").map(
      (l) => ({
        tributoId: Number(l.AADV_TBTO_ID),
        classificacaoId: Number(l.AADV_CLTR_ID),
        valor: texto(l.AADV_VALOR),
        ...vig(l, "AADV"),
      }),
    ),
    redutoresCompraGov: q("select * from REDUTOR_COMPRA_GOVERNAMENTAL").map((l) => ({
      valor: String(l.RCGO_VALOR),
      ...vig(l, "RCGO"),
    })),
    transferenciasCbs: q("select * from TRANSFERENCIA_CBS_ENTE_GOV").map((l) => ({
      valor: String(l.TCEG_VALOR),
      ...vig(l, "TCEG"),
    })),
    aliquotasAdValoremProduto: q(
      `select p.AAVP_ID, p.AAVP_NCM_CD, p.AAVP_INICIO_VIGENCIA, p.AAVP_FIM_VIGENCIA, a.AADV_TBTO_ID, a.AADV_VALOR
       from ALIQUOTA_AD_VALOREM_PRODUTO p
       join ALIQUOTA_AD_VALOREM a on a.AADV_ID = p.AAVP_AADV_ID`,
    ).map((l) => ({
      id: Number(l.AAVP_ID),
      ncm: String(l.AAVP_NCM_CD),
      tributoId: Number(l.AADV_TBTO_ID),
      valor: texto(l.AADV_VALOR),
      ...vig(l, "AAVP"),
    })),
    excecoesAdValoremProduto: q("select * from EXCECAO_AD_VALOREM_PRODUTO").map((l) => ({
      ncm: String(l.EAVP_NCM_CD),
      produtoId: Number(l.EAVP_AAVP_ID),
      ...vig(l, "EAVP"),
    })),
    aliquotasAdRemProduto: q(
      `select p.AARP_ID, p.AARP_NCM_CD, p.AARP_INICIO_VIGENCIA, p.AARP_FIM_VIGENCIA,
              a.AARE_TBTO_ID, a.AARE_VALOR, u.UNMD_SIGLA
       from ALIQUOTA_AD_REM_PRODUTO p
       join ALIQUOTA_AD_REM a on a.AARE_ID = p.AARP_AARE_ID
       join UNIDADE_MEDIDA u on u.UNMD_ID = a.AARE_UNMD_ID`,
    ).map((l) => ({
      id: Number(l.AARP_ID),
      ncm: String(l.AARP_NCM_CD),
      tributoId: Number(l.AARE_TBTO_ID),
      valor: texto(l.AARE_VALOR),
      unidade: String(l.UNMD_SIGLA),
      ...vig(l, "AARP"),
    })),
    excecoesAdRemProduto: q("select * from EXCECAO_AD_REM_PRODUTO").map((l) => ({
      ncm: String(l.EARP_NCM_CD),
      produtoId: Number(l.EARP_AARP_ID),
      ...vig(l, "EARP"),
    })),
    ncms: q("select NCM_CD from NCM where length(NCM_CD) = 8").map((l) => String(l.NCM_CD)),
    versaoTabelas: String(versao ? Object.values(versao)[0] : "desconhecida"),
    ncmVigencias: q("select NCM_CD, NCM_INICIO_VIGENCIA, NCM_FIM_VIGENCIA from NCM").map((l) => ({
      codigo: String(l.NCM_CD),
      ...vig(l, "NCM"),
    })),
    nbsVigencias: q("select NBS_CD, NBS_INICIO_VIGENCIA, NBS_FIM_VIGENCIA from NBS").map((l) => ({
      codigo: String(l.NBS_CD),
      ...vig(l, "NBS"),
    })),
    ncmAplicavel: q("select * from NCM_APLICAVEL").map((l) => ({
      id: Number(l.NCMA_ID),
      ncm: String(l.NCMA_NCM_CD),
      classificacaoId: Number(l.NCMA_CLTR_ID),
      ...vig(l, "NCMA"),
    })),
    excecoesNcmAplicavel: q("select * from EXCECAO_NCM_APLICAVEL").map((l) => ({
      ncm: String(l.ENCM_NCM_CD),
      ncmAplicavelId: Number(l.ENCM_NCMA_ID),
      ...vig(l, "ENCM"),
    })),
    nbsAplicavel: q("select * from NBS_APLICAVEL").map((l) => ({
      id: Number(l.NBSA_ID),
      nbs: String(l.NBSA_NBS_CD),
      classificacaoId: Number(l.NBSA_CLTR_ID),
      ...vig(l, "NBSA"),
    })),
    excecoesNbsAplicavel: q("select * from EXCECAO_NBS_APLICAVEL").map((l) => ({
      nbs: String(l.ENBS_NBS_CD),
      nbsAplicavelId: Number(l.ENBS_NBSA_ID),
      ...vig(l, "ENBS"),
    })),
    tiposDfe: q("select * from TIPO_DFE where TPDF_TIPO is not null").map((l) => ({
      id: Number(l.TPDF_ID),
      tipo: Number(l.TPDF_TIPO),
      sigla: String(l.TPDF_SIGLA),
      permiteNcmZero: l.TPDF_B_PERMITE_NCM_ZERO === 1,
      possuiTratamento: l.TPDF_B_POSSUI_TRATAMENTO_CALCULADORA === 1,
      ...vig(l, "TPDF"),
    })),
    tiposDfeClassificacao: q("select * from TIPO_DFE_CLASSIFICACAO").map((l) => ({
      classificacaoId: Number(l.TDCL_CLTR_ID),
      tipoDfeId: Number(l.TDCL_TPDF_ID),
      ...vig(l, "TDCL"),
    })),
  };
  db.close();
  return tabelas;
}

/** Dados só do gerador: quais NCM/NBS o JAR aceita para cada classificação. Não vão para o motor. */
export interface Nomenclaturas {
  ncmAplicavel: (Vigencia & { id: number; ncm: string; classificacaoId: number })[];
  excecoesNcm: (Vigencia & { ncm: string; ncmAplicavelId: number })[];
  nbsAplicavel: (Vigencia & { id: number; nbs: string; classificacaoId: number })[];
  ncms: (Vigencia & { codigo: string })[];
  nbs: (Vigencia & { codigo: string })[];
  excecoesNbs: (Vigencia & { nbs: string; nbsAplicavelId: number })[];
  /**
   * NCM com registro de Imposto Seletivo. A bateria de CBS/IBS pula esses códigos porque não manda o
   * grupo de IS; os casos de IS estão em `casosIs.ts` e usam esses NCM de propósito.
   */
  ncmComImpostoSeletivo: string[];
}

export function extrairNomenclaturas(caminhoDb: string): Nomenclaturas {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });
  const q = (sql: string) => db.prepare(sql).all() as Linha[];
  const vig = (l: Linha, p: string): Vigencia => ({
    inicioVigencia: String(l[`${p}_INICIO_VIGENCIA`]),
    fimVigencia: l[`${p}_FIM_VIGENCIA`] ? String(l[`${p}_FIM_VIGENCIA`]) : null,
  });
  const r: Nomenclaturas = {
    ncmAplicavel: q("select * from NCM_APLICAVEL").map((l) => ({
      id: Number(l.NCMA_ID),
      ncm: String(l.NCMA_NCM_CD),
      classificacaoId: Number(l.NCMA_CLTR_ID),
      ...vig(l, "NCMA"),
    })),
    excecoesNcm: q("select * from EXCECAO_NCM_APLICAVEL").map((l) => ({
      ncm: String(l.ENCM_NCM_CD),
      ncmAplicavelId: Number(l.ENCM_NCMA_ID),
      ...vig(l, "ENCM"),
    })),
    nbsAplicavel: q("select * from NBS_APLICAVEL").map((l) => ({
      id: Number(l.NBSA_ID),
      nbs: String(l.NBSA_NBS_CD),
      classificacaoId: Number(l.NBSA_CLTR_ID),
      ...vig(l, "NBSA"),
    })),
    ncms: q("select * from NCM where length(NCM_CD) = 8").map((l) => ({
      codigo: String(l.NCM_CD),
      ...vig(l, "NCM"),
    })),
    nbs: q("select * from NBS where length(NBS_CD) = 9").map((l) => ({
      codigo: String(l.NBS_CD),
      ...vig(l, "NBS"),
    })),
    excecoesNbs: q("select * from EXCECAO_NBS_APLICAVEL").map((l) => ({
      nbs: String(l.ENBS_NBS_CD),
      nbsAplicavelId: Number(l.ENBS_NBSA_ID),
      ...vig(l, "ENBS"),
    })),
    ncmComImpostoSeletivo: [
      ...q("select AAVP_NCM_CD c from ALIQUOTA_AD_VALOREM_PRODUTO"),
      ...q("select AARP_NCM_CD c from ALIQUOTA_AD_REM_PRODUTO"),
    ].map((l) => String(l.c)),
  };
  db.close();
  return r;
}
