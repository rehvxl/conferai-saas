// Catálogo VSN do JAR do Simples Nacional (CodigoValidacaoSimples.java, commit fixado em oraculo/simples/versao.env).
// Código e título: o `title` da resposta de erro. A descrição longa do catálogo oficial não é usada pelo motor.
export const CODIGOS_VSN = {
  BASE_AUSENTE: { code: "VSN-001", title: "Base de cálculo do Simples ausente" },
  BASE_INVALIDA: {
    code: "VSN-002",
    title: "Base de cálculo do Simples inválida (negativa/fora do formato)",
  },
  IS_INVALIDO: {
    code: "VSN-003",
    title: "Valor do Imposto Seletivo inválido (negativo/fora do formato)",
  },
  ALIQUOTA_CBS_AUSENTE: { code: "VSN-004", title: "Alíquota pCBSSN ausente" },
  ALIQUOTA_CBS_INVALIDA: {
    code: "VSN-005",
    title: "Alíquota pCBSSN inválida (negativa/fora do formato)",
  },
  ALIQUOTA_IBS_AUSENTE: { code: "VSN-006", title: "Alíquota pIBSSN ausente" },
  ALIQUOTA_IBS_INVALIDA: {
    code: "VSN-007",
    title: "Alíquota pIBSSN inválida (negativa/fora do formato)",
  },
  NUMERO_AUSENTE: { code: "VSN-010", title: "Número do item ausente" },
  ITENS_VAZIOS: { code: "VSN-011", title: "Lista de itens vazia" },
  DATA_INVALIDA: { code: "VSN-012", title: "Data do fato gerador ausente/inválida" },
  DADO_GLOBAL_AUSENTE: { code: "VSN-013", title: "Dado global obrigatório ausente" },
  TPDOC_AUSENTE: { code: "VSN-014", title: "Tipo de documento fiscal (tpDoc) ausente" },
  TPDOC_NAO_SUPORTADO: { code: "VSN-015", title: "Tipo de documento fiscal (tpDoc) não suportado" },
  CRT_INVALIDO: { code: "VSN-016", title: "Código de Regime Tributário (CRT) ausente/inválido" },
  TPREGIMEIBSCBS_INVALIDO: {
    code: "VSN-017",
    title: "Tipo de regime do IBS/CBS (tpRegimeIBSCBS) inválido",
  },
  TPREGIMEIBSCBS_INCOMPATIVEL: { code: "VSN-018", title: "tpRegimeIBSCBS incompatível com o CRT" },
  OPERACAO_FORA_ESCOPO: {
    code: "VSN-019",
    title: "Operação fora do escopo do cálculo do Simples Nacional",
  },
  CCLASSTRIB_AUSENTE: {
    code: "VSN-020",
    title: "Código de Classificação Tributária (cClassTrib) ausente",
  },
  CCLASSTRIB_DESCONHECIDO: {
    code: "VSN-021",
    title: "cClassTrib desconhecido ou fora de vigência",
  },
  CCLASSTRIB_INCOMPATIVEL_TPDOC: { code: "VSN-022", title: "cClassTrib incompatível com o tpDoc" },
  CATIVSN_INCOMPATIVEL_CCLASSTRIB: {
    code: "VSN-023",
    title: "Código de Atividade do Simples Nacional incompatível com cClassTrib",
  },
  TPENTEGOV_INVALIDO: { code: "VSN-024", title: "Tipo de ente governamental (tpEnteGov) inválido" },
  COMPRA_GOV_SEM_VIGENCIA: {
    code: "VSN-025",
    title: "Parametrização de compra governamental indisponível para a data",
  },
  PARAMETRIZACAO_INDISPONIVEL: {
    code: "VSN-026",
    title: "Parametrização do cálculo do Simples Nacional indisponível para a data",
  },
  CCLASSTRIB_NAO_IMPLEMENTADO: {
    code: "VSN-027",
    title: "cClassTrib sem tratamento implementado no cálculo do Simples Nacional",
  },
  NI_CONTRIBUINTE_INVALIDO: {
    code: "VSN-028",
    title: "Identificação do contribuinte (niContribuinte) ausente ou inválida",
  },
  ALIQUOTAS_EFETIVAS_INDISPONIVEIS: {
    code: "VSN-029",
    title:
      "Alíquotas efetivas do Simples Nacional indisponíveis para o contribuinte no período de apuração",
  },
  OPSIMPNAC_INVALIDO: {
    code: "VSN-030",
    title: "Situação perante o Simples Nacional (opSimpNac) ausente ou inválida",
  },
  REGAPIBSCBSSN_INVALIDO: {
    code: "VSN-031",
    title: "Regime de apuração do IBS e da CBS no Simples (regApIBSCBSSN) incoerente ou inválido",
  },
  REGAPTRIBSN_INVALIDO: {
    code: "VSN-032",
    title: "Regime de apuração dos tributos no Simples (regApTribSN) incoerente ou inválido",
  },
  CAMPO_REGIME_PROIBIDO: { code: "VSN-033", title: "Campo de regime não pertence ao documento" },
  QUANTIDADE_ITENS_INVALIDA: {
    code: "VSN-034",
    title: "Número de itens não admitido pelo documento",
  },
  IS_NAO_ADMITIDO: { code: "VSN-035", title: "Imposto Seletivo não admitido pelo documento" },
  TRIBISSQN_INVALIDO: {
    code: "VSN-036",
    title: "Tributação do ISSQN (tribISSQN) ausente ou inválida",
  },
  TPRETISSQN_INVALIDO: {
    code: "VSN-037",
    title: "Retenção do ISSQN (tpRetISSQN) ausente ou inválida",
  },
  TPBM_INVALIDO: { code: "VSN-038", title: "Tipo de benefício municipal (tpBM) inválido" },
  ALIQUOTAS_EFETIVAS_AUSENTES: {
    code: "VSN-039",
    title: "Alíquotas efetivas do contribuinte (aliquotasEfetivas) ausentes",
  },
  FATOR_R_AUSENTE: { code: "VSN-040", title: 'Fator "r" (fatorR) ausente' },
  NCM_NBS_SIMULTANEOS: { code: "VSN-041", title: "NCM e NBS simultâneos" },
  NCM_INCOMPLETO: { code: "VSN-042", title: "NCM incompleto" },
  NBS_INCOMPLETO: { code: "VSN-043", title: "NBS incompleto" },
  NOMENCLATURA_OBRIGATORIA: { code: "VSN-044", title: "Nomenclatura obrigatória" },
  NOMENCLATURA_INCOMPATIVEL: {
    code: "VSN-045",
    title: "Nomenclatura incompatível com o documento",
  },
  NOMENCLATURA_NAO_PERMITIDA: { code: "VSN-046", title: "Nomenclatura não permitida" },
  NCM_NAO_APLICAVEL: { code: "VSN-047", title: "NCM não aplicável" },
  NBS_NAO_APLICAVEL: { code: "VSN-048", title: "NBS não aplicável" },
  NCM_NAO_ENCONTRADO: { code: "VSN-049", title: "NCM desconhecido" },
  NBS_NAO_ENCONTRADO: { code: "VSN-050", title: "NBS desconhecido" },
  NOMENCLATURA_FORMATO_INVALIDO: { code: "VSN-051", title: "Formato de nomenclatura inválido" },
  DESCONHECIDO: { code: "VSN-000", title: "Erro de validação não categorizado" },
  FALHA_TECNICA: { code: "VSN-999", title: "Falha técnica no cálculo do item" },
} as const;

export type CodigoVsn = keyof typeof CODIGOS_VSN;
