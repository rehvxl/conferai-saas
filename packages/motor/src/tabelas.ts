/** Datas civis em `AAAA-MM-DD`; valores numéricos como texto decimal, para nunca passar por `number`. */
export type Data = string;

export interface Vigencia {
  inicioVigencia: Data;
  fimVigencia: Data | null;
}

export const TRIBUTO_ID = { CBS: 2, IBS_ESTADUAL: 3, IBS_MUNICIPAL: 4 } as const;
export type Tributo = keyof typeof TRIBUTO_ID;

/**
 * Recorte das tabelas oficiais (calculadora-rtc-regime-regular) de que o cálculo de CBS/IBS precisa.
 * Cada lista espelha uma tabela do banco oficial, com os mesmos nomes de coluna em camelCase.
 * O motor não carrega nada: quem chama entrega as tabelas da Versão vigente.
 */
export interface TabelasCbsIbs {
  tributos: (Vigencia & { id: number })[]; // TRIBUTO
  situacoes: (Vigencia & {
    // SITUACAO_TRIBUTARIA
    id: number;
    codigo: string;
    inGrupoIbsCbs: boolean;
    inGrupoReducao: boolean;
  })[];
  tributosSituacoes: (Vigencia & { situacaoId: number; tributoId: number })[]; // TRIBUTO_SITUACAO_TRIBUTARIA
  classificacoes: (Vigencia & {
    // CLASSIFICACAO_TRIBUTARIA
    id: number;
    codigo: string;
    situacaoId: number;
    tipoAliquota: string;
    inGrupoMonofasiaPadrao: boolean;
    inGrupoMonofasiaReten: boolean;
    inGrupoMonofasiaRet: boolean;
    inGrupoMonofasiaDiferimento: boolean;
  })[];
  tratamentosClassificacoes: (Vigencia & { classificacaoId: number; tratamentoId: number })[]; // TRATAMENTO_CLASSIFICACAO
  tratamentos: {
    // TRATAMENTO_TRIBUTARIO (as fórmulas são aritmética simples sobre variáveis nomeadas)
    id: number;
    expressaoAliquota: string | null;
    expressaoAliquotaEfetiva: string | null;
    expressaoBaseCalculo: string;
    expressaoTributoCalculado: string;
    expressaoTributoDevido: string | null;
    expressaoPercentualDiferimento: string | null;
    expressaoValorDiferimento: string | null;
    exigeGrupoDesoneracao: boolean;
    incompativelComSuspensao: boolean;
    possuiPercentualReducao: boolean;
    possuiAjuste: boolean;
    possuiMonofasia: boolean;
  }[];
  percentuaisReducao: (Vigencia & { classificacaoId: number; tributoId: number; valor: string })[]; // PERCENTUAL_REDUCAO
  aliquotasReferencia: (Vigencia & { tributoId: number; valor: string })[]; // ALIQUOTA_REFERENCIA
  /** ALIQUOTA_AD_VALOREM com classificação: alíquota fixa e uniforme setorial por cClassTrib (valor nulo = não definida). */
  aliquotasAdValorem: (Vigencia & {
    tributoId: number;
    classificacaoId: number;
    valor: string | null;
  })[];
  redutoresCompraGov: (Vigencia & { valor: string })[]; // REDUTOR_COMPRA_GOVERNAMENTAL
  transferenciasCbs: (Vigencia & { valor: string })[]; // TRANSFERENCIA_CBS_ENTE_GOV
  /**
   * ALIQUOTA_AD_VALOREM_PRODUTO com tributo e valor da ALIQUOTA_AD_VALOREM.
   * A busca do JAR não filtra a vigência da alíquota, só a do vínculo com o NCM; valor nulo é incidência sem taxa.
   */
  aliquotasAdValoremProduto: (Vigencia & {
    id: number;
    ncm: string;
    tributoId: number;
    valor: string | null;
  })[];
  excecoesAdValoremProduto: (Vigencia & { ncm: string; produtoId: number })[]; // EXCECAO_AD_VALOREM_PRODUTO
  /** ALIQUOTA_AD_REM_PRODUTO, no mesmo recorte. A unidade da tabela não entra no cálculo: a saída usa a da entrada. */
  aliquotasAdRemProduto: (Vigencia & {
    id: number;
    ncm: string;
    tributoId: number;
    valor: string | null;
    unidade: string;
  })[];
  excecoesAdRemProduto: (Vigencia & { ncm: string; produtoId: number })[]; // EXCECAO_AD_REM_PRODUTO
  /** NCM de 8 dígitos. A busca de alíquota do Imposto Seletivo exige que o código exista. */
  ncms: string[];
  /**
   * Identificador da Versão das tabelas que o chamador entregou (o JAR expõe o mesmo número
   * em `X-CALC-DB-VERSION`). O motor só devolve o que recebeu.
   */
  versaoTabelas?: string;
  /** NCM com vigência, de qualquer tamanho. Ausente: a validação cai na lista `ncms` (testes). */
  ncmVigencias?: (Vigencia & { codigo: string })[];
  nbsVigencias?: (Vigencia & { codigo: string })[];
  /** NCM_APLICAVEL. Ausente: o motor não critica o anexo (tabelas sintéticas dos testes). */
  ncmAplicavel?: (Vigencia & { id: number; ncm: string; classificacaoId: number })[];
  excecoesNcmAplicavel?: (Vigencia & { ncm: string; ncmAplicavelId: number })[];
  nbsAplicavel?: (Vigencia & { id: number; nbs: string; classificacaoId: number })[];
  excecoesNbsAplicavel?: (Vigencia & { nbs: string; nbsAplicavelId: number })[];
  /**
   * TIPO_DFE. Ausente: o motor não critica o vínculo com o documento (tabelas sintéticas dos testes).
   * `sigla` é o texto do banco; a mensagem de nomenclatura usa a sigla canônica do JAR.
   */
  tiposDfe?: (Vigencia & {
    id: number;
    tipo: number;
    sigla: string;
    permiteNcmZero: boolean;
    possuiTratamento: boolean;
  })[];
  /** TIPO_DFE_CLASSIFICACAO: vínculo vigente entre a classificação e o tipo de documento. */
  tiposDfeClassificacao?: (Vigencia & { classificacaoId: number; tipoDfeId: number })[];
}

export const vigenteEm = (v: Vigencia, data: Data): boolean =>
  v.inicioVigencia <= data && (v.fimVigencia === null || v.fimVigencia >= data);
