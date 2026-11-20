import { DatabaseSync } from "node:sqlite";
import type { TabelasSimples, Vigencia } from "../../src/index.ts";

export interface TabelasSimplesExtraidas extends TabelasSimples {
  versaoTabelas: string;
}

type Linha = Record<string, string | number | null>;

/**
 * Lê o banco SQLite do regime regular (mesmo commit de ../versao.env) e devolve o recorte que o motor do Simples
 * usa. Falha se uma premissa do port deixar de valer.
 */
export function extrairTabelasSimples(caminhoDb: string): TabelasSimplesExtraidas {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });
  const q = (sql: string) => db.prepare(sql).all() as Linha[];
  const vig = (l: Linha, p: string): Vigencia => ({
    inicioVigencia: String(l[`${p}_INICIO_VIGENCIA`]),
    fimVigencia: l[`${p}_FIM_VIGENCIA`] ? String(l[`${p}_FIM_VIGENCIA`]) : null,
  });
  const texto = (v: string | number | null | undefined) =>
    v === null || v === undefined || v === "" ? null : String(v);
  const inteiroOuNulo = (v: string | number | null | undefined) =>
    v === null || v === undefined ? null : Number(v);
  const vocabulario = (v: string | number | null | undefined) =>
    v === "CRT" || v === "NFSE" ? v : null;

  // O motor só conhece estes domínios. Se a Receita criar um valor novo, a extração para antes da bateria.
  const [versao] = q(
    "select VRBD_VERSAO_BASE_DADO from VERSAO_BASE_DADO order by VRBD_ID desc limit 1",
  );
  const versaoTabelas = String(versao ? Object.values(versao)[0] : "desconhecida");
  const tabelas: TabelasSimplesExtraidas = {
    versaoTabelas,
    atividades: q("select * from ATIVIDADE_SIMPLES_NACIONAL").map((l) => ({
      id: Number(l.ATSN_ID),
      ordem: Number(l.ATSN_ORDEM),
      cAtivSN: String(l.ATSN_CATIVSN),
      descricao: String(l.ATSN_DESCRICAO),
      anexoSemFatorR: texto(l.ATSN_ANEXO_SEM_FATOR_R),
      anexoComFatorR: texto(l.ATSN_ANEXO_COM_FATOR_R),
      rotulo: String(l.ATSN_ROTULO),
      rotuloCurto: String(l.ATSN_ROTULO_CURTO),
      naoTributavel: l.ATSN_IN_NAO_TRIBUTAVEL === 1,
      issNoSimples: l.ATSN_IN_ISS_NO_SIMPLES === 1,
      admiteBeneficioMunicipal: l.ATSN_IN_ADMITE_BENEFICIO_MUNICIPAL === 1,
      ...vig(l, "ATSN"),
    })),
    tiposDfe: q("select * from TIPO_DFE").map((l) => ({
      id: Number(l.TPDF_ID),
      tipo: Number(l.TPDF_TIPO),
      sigla: String(l.TPDF_SIGLA),
      permiteNcmZero: l.TPDF_B_PERMITE_NCM_ZERO === 1,
      possuiTratamentoCalculadora: l.TPDF_B_POSSUI_TRATAMENTO_CALCULADORA === 1,
      ...vig(l, "TPDF"),
    })),
    tiposDfeAtividade: q("select * from TIPO_DFE_ATIVIDADE_SIMPLES_NACIONAL").map((l) => ({
      atividadeId: Number(l.TDAS_ATSN_ID),
      tipoDfeId: Number(l.TDAS_TPDF_ID),
      ...vig(l, "TDAS"),
    })),
    tiposDfeCalculo: q("select * from TIPO_DFE_CALCULO_SIMPLES_NACIONAL").map((l) => {
      const v = vocabulario(l.TDCS_VOCABULARIO_REGIME);
      if (v === null)
        throw new Error(`Vocabulário de regime desconhecido: ${l.TDCS_VOCABULARIO_REGIME}`);
      return {
        tipoDfeId: Number(l.TDCS_TPDF_ID),
        vocabulario: v,
        casasAliquota: inteiroOuNulo(l.TDCS_CASAS_ALIQUOTA_CALCULO),
        maximoItens: inteiroOuNulo(l.TDCS_MAXIMO_ITENS),
        admiteImpostoSeletivo: l.TDCS_IN_ADMITE_IS === 1,
        ...vig(l, "TDCS"),
      };
    }),
    tiposDfeClassificacao: q("select * from TIPO_DFE_CLASSIFICACAO").map((l) => ({
      classificacaoId: Number(l.TDCL_CLTR_ID),
      tipoDfeId: Number(l.TDCL_TPDF_ID),
      ...vig(l, "TDCL"),
    })),
    regimes: q("select * from REGIME_APURACAO_SIMPLES_NACIONAL").map((l) => ({
      id: Number(l.RASN_ID),
      codigo: String(l.RASN_CD) as TabelasSimples["regimes"][number]["codigo"],
      calculaTributos: l.RASN_IN_CALCULA_TRIBUTOS === 1,
      geraIbs: l.RASN_IN_GERA_IBS === 1,
      destinoDevido: texto(
        l.RASN_DESTINO_DEVIDO,
      ) as TabelasSimples["regimes"][number]["destinoDevido"],
      destinoPendenteSuspenso: texto(
        l.RASN_DESTINO_PENDENTE_SUSPENSO,
      ) as TabelasSimples["regimes"][number]["destinoPendenteSuspenso"],
      ...vig(l, "RASN"),
    })),
    enquadramentos: q("select * from ENQUADRAMENTO_REGIME_SIMPLES_NACIONAL").map((l) => {
      const v = vocabulario(l.ERSN_VOCABULARIO_REGIME);
      if (v === null)
        throw new Error(`Vocabulário de regime desconhecido: ${l.ERSN_VOCABULARIO_REGIME}`);
      return {
        vocabulario: v,
        crt: inteiroOuNulo(l.ERSN_CRT),
        tpRegimeIbsCbs: inteiroOuNulo(l.ERSN_TPREGIMEIBSCBS),
        opSimpNac: inteiroOuNulo(l.ERSN_OPSIMPNAC),
        regApIbsCbsSn: inteiroOuNulo(l.ERSN_REGAPIBSCBSSN),
        regimeId: Number(l.ERSN_RASN_ID),
        ...vig(l, "ERSN"),
      };
    }),
    tiposReceitaBruta: q("select * from TIPO_RECEITA_BRUTA_SIMPLES_NACIONAL").map((l) => ({
      codigo: Number(l.TRBS_CD),
      descricao: String(l.TRBS_DESCRICAO),
      compoeReceita: l.TRBS_IN_COMPOE_RECEITA === 1,
      impostoSeletivoCompoeReceita: l.TRBS_IN_IS_COMPOE_RECEITA === 1,
      fatorReceita: String(l.TRBS_FATOR_RECEITA),
      pendenteSuspenso: l.TRBS_IN_PENDENTE_SUSPENSO === 1,
      exigeAliquota: l.TRBS_IN_EXIGE_ALIQUOTA === 1,
      vedadoNaoTributavel: l.TRBS_IN_VEDADO_NAO_TRIBUTAVEL === 1,
      vocabulario: vocabulario(l.TRBS_VOCABULARIO_REGIME),
      ...vig(l, "TRBS"),
    })),
    transicoesCompraGov: q("select * from TRANSICAO_ALIQUOTA_COMPRA_GOV_SIMPLES_NACIONAL").map(
      (l) => ({
        fator: String(l.TACG_FATOR),
        ...vig(l, "TACG"),
      }),
    ),
    situacoesIssParAliquota: q("select * from SITUACAO_ISS_PAR_ALIQUOTA_SIMPLES_NACIONAL").map(
      (l) => ({
        id: Number(l.SIPA_ID),
        campo: String(l.SIPA_CAMPO),
        valor: Number(l.SIPA_VALOR),
        regra: String(l.SIPA_REGRA) as TabelasSimples["situacoesIssParAliquota"][number]["regra"],
        tipoAliquota: String(
          l.SIPA_TIPO_ALIQUOTA,
        ) as TabelasSimples["situacoesIssParAliquota"][number]["tipoAliquota"],
        ordem: Number(l.SIPA_ORDEM),
        ...vig(l, "SIPA"),
      }),
    ),
    classificacoes: q("select * from CLASSIFICACAO_TRIBUTARIA").map((l) => ({
      id: Number(l.CLTR_ID),
      codigo: String(l.CLTR_CD),
      situacaoId: Number(l.CLTR_SITR_ID),
      tpRBSN: inteiroOuNulo(l.CLTR_TPRBSN),
      ...vig(l, "CLTR"),
    })),
    tributos: q("select * from TRIBUTO").map((l) => ({ id: Number(l.TBTO_ID), ...vig(l, "TBTO") })),
    situacoes: q("select * from SITUACAO_TRIBUTARIA").map((l) => ({
      id: Number(l.SITR_ID),
      ...vig(l, "SITR"),
    })),
    tributosSituacoes: q("select * from TRIBUTO_SITUACAO_TRIBUTARIA").map((l) => ({
      situacaoId: Number(l.TRST_SITR_ID),
      tributoId: Number(l.TRST_TBTO_ID),
      ...vig(l, "TRST"),
    })),
    tratamentosClassificacoes: q("select * from TRATAMENTO_CLASSIFICACAO").map((l) => ({
      classificacaoId: Number(l.TRCL_CLTR_ID),
      tratamentoId: Number(l.TRCL_TRTR_ID),
      ...vig(l, "TRCL"),
    })),
    tratamentos: q("select * from TRATAMENTO_TRIBUTARIO").map((l) => ({
      id: Number(l.TRTR_ID),
      possuiAjuste: l.TRTR_IN_POSSUI_AJUSTE === 1,
      ...vig(l, "TRTR"),
    })),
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
  };
  db.close();
  return tabelas;
}
