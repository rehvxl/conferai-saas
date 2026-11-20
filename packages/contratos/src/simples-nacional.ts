import { z } from "zod";
import { VersaoTabelasQuerySchema, VersaoTabelasResumoSchema } from "./tabelas.ts";

// Simples Nacional (issue #54): Atividades, Classificação por data e Simulação de CBS e IBS. Os nomes dos
// campos de entrada e de saída da Simulação são os da calculadora da Receita (cAtivSN, pCBSSN, vRBSNitem...).

export const CoberturaPgdasDSchema = z
  .object({
    aliquotaEfetivaCoberta: z.literal(false),
    aviso: z.string().meta({
      description:
        "Texto para a tela exibir: a alíquota efetiva (RBT12, faixa e dedução) continua no PGDAS-D.",
    }),
  })
  .meta({ id: "CoberturaPgdasD" });

const ConsultaVigenciaQuery = VersaoTabelasQuerySchema.extend({
  data: z.iso.date().optional().meta({
    description:
      "Data civil da vigência consultada. Padrão: `em`, se informada, senão hoje (fuso de Brasília).",
  }),
});

export const AtividadesSimplesQuerySchema = ConsultaVigenciaQuery.extend({
  anexos: z.string().optional().meta({
    description: "Anexos que o contribuinte tem configurados, separados por vírgula (I a V).",
  }),
  tpDoc: z.string().optional().meta({ description: "Tipo do documento fiscal (55, 65, 91...)." }),
  cClassTrib: z.string().optional(),
});

export const AtividadeSimplesQuerySchema = AtividadesSimplesQuerySchema.omit({ anexos: true });

export const ClassificacaoSimplesQuerySchema = ConsultaVigenciaQuery.extend({
  tpDoc: z.coerce
    .number()
    .int()
    .nonnegative()
    .optional()
    .meta({ description: "Tipo do documento fiscal (55, 65, 91...)." }),
  vocabulario: z.enum(["CRT", "NFSE"]).optional().meta({
    description: "Vocabulário do documento: decide qual linha do efeito na receita vale.",
  }),
});

export const AtividadeSimplesSchema = z
  .object({
    codigo: z.string().meta({ description: "cAtivSN", example: "01" }),
    ordem: z.number().int(),
    descricao: z.string(),
    anexoSemFatorR: z.string().nullable(),
    anexoComFatorR: z.string().nullable(),
    sujeitaFatorR: z.boolean(),
    rotuloAnexo: z.string(),
    rotuloCurtoAnexo: z.string(),
    disponivel: z.boolean(),
    anexosFaltantes: z.array(z.string()),
    modoFatorR: z.enum(["NAO_APLICAVEL", "OPCIONAL", "INDISPONIVEL", "OBRIGATORIO"]),
    tpDocsAdmissiveis: z.array(z.string()),
    admissivelNoDocumento: z.boolean().optional(),
    compativelComClassTrib: z.boolean().optional(),
  })
  .meta({ id: "AtividadeSimples" });

export const ListaAtividadesSimplesSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    data: z.iso.date(),
    atividades: z.array(AtividadeSimplesSchema),
    pgdasD: CoberturaPgdasDSchema,
  })
  .meta({ id: "ListaAtividadesSimples" });

export const AtividadeSimplesDetalheSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    data: z.iso.date(),
    atividade: AtividadeSimplesSchema,
    pgdasD: CoberturaPgdasDSchema,
  })
  .meta({ id: "AtividadeSimplesDetalhe" });

export const TipoReceitaBrutaSchema = z
  .object({
    codigo: z.number().int().meta({ description: "tpRBSN" }),
    descricao: z.string(),
    compoeReceita: z.boolean(),
    impostoSeletivoCompoeReceita: z.boolean(),
    fatorReceita: z.string().meta({ description: "Fração da receita tributada, texto decimal." }),
    pendenteSuspenso: z.boolean(),
    exigeAliquota: z.boolean(),
    vedadoNaoTributavel: z.boolean(),
    vocabulario: z.enum(["CRT", "NFSE"]).nullable(),
  })
  .meta({ id: "TipoReceitaBruta" });

export const ClassificacaoSimplesSchema = z
  .object({
    codigo: z.string().meta({ description: "cClassTrib" }),
    tpRBSN: z.number().int().nullable(),
    tipoReceitaBruta: TipoReceitaBrutaSchema.nullable(),
    naoImplementada: z.boolean().meta({
      description:
        "O tratamento ainda não foi implementado na calculadora: a Simulação o recusa (VSN-027).",
    }),
    admissivelNoDocumento: z.boolean().optional(),
  })
  .meta({ id: "ClassificacaoSimples" });

export const ClassificacaoSimplesDetalheSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    data: z.iso.date(),
    classificacao: ClassificacaoSimplesSchema,
    pgdasD: CoberturaPgdasDSchema,
  })
  .meta({ id: "ClassificacaoSimplesDetalhe" });

// ---- Simulação ---------------------------------------------------------------------------------

// Texto opcional: o motor valida formato e presença com os códigos VSN da Receita (resposta 422).
const txt = z.string().nullish();

const ParAliquotasSchema = z.object({ pCBSSN: txt, pIBSSN: txt });
const AnexoComIssSchema = ParAliquotasSchema.extend({
  semRedistribuicaoISS: ParAliquotasSchema.nullish(),
});

export const AliquotasEfetivasSchema = z
  .object({
    fatorR: z.boolean().nullish(),
    impedimentoSublimite: z.boolean().nullish(),
    anexoI: ParAliquotasSchema.nullish(),
    anexoII: ParAliquotasSchema.nullish(),
    anexoIII: AnexoComIssSchema.nullish(),
    anexoIV: AnexoComIssSchema.nullish(),
    anexoV: AnexoComIssSchema.nullish(),
  })
  .meta({
    id: "AliquotasEfetivas",
    description:
      "A linha do PGDAS-D do contribuinte, em pontos percentuais como texto. Quem chama a informa: a API não a calcula.",
  });

export const ItemSimulacaoSimplesSchema = z.object({
  numero: z.number().int().nullish(),
  cAtivSN: txt,
  cClassTrib: txt,
  nbs: txt,
  ncm: txt,
  baseCalculo: txt,
  valorImpostoSeletivo: txt,
  tribISSQN: txt,
  tpRetISSQN: txt,
  tpBM: txt,
});

export const SimulacaoSimplesEntradaSchema = z
  .object({
    id: txt,
    versao: txt,
    data: txt.meta({ description: "Data do fato gerador (AAAA-MM-DD): rege todas as vigências." }),
    tpDoc: txt,
    CRT: txt,
    tpRegimeIBSCBS: txt,
    opSimpNac: txt,
    regApIBSCBSSN: txt,
    regApTribSN: txt,
    tpEnteGov: txt,
    aliquotasEfetivas: AliquotasEfetivasSchema.nullish(),
    itens: z.array(ItemSimulacaoSimplesSchema.nullable()).nullish(),
  })
  .meta({ id: "SimulacaoSimplesEntrada" });

const ErroDoCalculoSchema = z.object({
  code: z.string(),
  title: z.string(),
  pointer: z.string(),
  detail: z.string(),
});

const TributosSimplesSchema = z.object({
  vRBSNitem: z.string(),
  tpRBSN: z.number().int(),
  tpRBSNDescricao: z.string(),
  vBC: z.string().optional(),
  pIBSSN: z.string().optional(),
  vIBSSN: z.string().optional(),
  vIBSPendSusp: z.string().optional(),
  pCBSSN: z.string().optional(),
  vCBSSN: z.string().optional(),
  vCBSPendSusp: z.string().optional(),
  IS: z.object({ valor: z.string() }).optional(),
  totalItem: z.string().optional(),
  memoriaCalculo: z.object({ cbs: z.string(), ibs: z.string().optional() }).optional(),
});

const ObjetoSimplesSchema = z.object({
  nObj: z.number().int(),
  estadoItem: z.enum([
    "CALCULADO",
    "NAO_CALCULADO",
    "NAO_IMPLEMENTADO",
    "INCONSISTENCIA_ENTRADA",
    "FALHA_TECNICA",
  ]),
  motivoEstado: z
    .object({
      codigo: z.enum([
        "REGIME_SOMENTE_RECEITA",
        "CATIVSN_AUSENTE",
        "CATIVSN_DESCONHECIDO",
        "CATIVSN_INADMISSIVEL_NO_DOCUMENTO",
        "ANEXO_SEM_ALIQUOTA_CBS",
      ]),
      descricao: z.string(),
    })
    .optional(),
  tribCalc: TributosSimplesSchema.optional(),
  erros: z.array(ErroDoCalculoSchema).optional(),
});

const ResolucaoAliquotaItemSchema = z.object({
  numero: z.number().int().nullable(),
  cAtivSN: z.string().nullable(),
  anexoAplicado: z.string().nullable(),
  tipoAliquota: z
    .enum(["SEM_ALIQUOTA", "PAR_UNICO", "SEM_REDISTRIBUICAO", "COM_REDISTRIBUICAO"])
    .nullable(),
  regraAliquota: z
    .enum([
      "DOCUMENTO",
      "ATIVIDADE_NAO_TRIBUTADA",
      "ANEXO_SEM_ISS",
      "ISS_FORA_DO_SIMPLES",
      "ATIVIDADE_SEM_ISS",
      "ISS_NAO_INCIDE",
      "ISENCAO_MUNICIPAL",
      "ISS_RETIDO",
      "PADRAO",
    ])
    .nullable(),
  pIBSSN: z.string().nullable(),
  pCBSSN: z.string().nullable(),
  motivo: z.enum([
    "RESOLVIDA",
    "ATIVIDADE_SEM_ANEXO",
    "ATIVIDADE_DESCONHECIDA",
    "ANEXO_SEM_ALIQUOTA",
    "ATIVIDADE_INADMISSIVEL_NO_DOCUMENTO",
    "FATOR_R_AUSENTE",
    "ITEM_NAO_IMPLEMENTADO",
  ]),
  avisos: z.array(z.string()),
});

export const SimulacaoSimplesSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    oper: z.object({
      data: z.string(),
      tpDoc: z.string(),
      CRT: z.string().optional(),
      tpRegimeIBSCBS: z.string().optional(),
      opSimpNac: z.string().optional(),
      regApIBSCBSSN: z.string().optional(),
      regApTribSN: z.string().optional(),
      tpEnteGov: z.string().optional(),
      regimeApuracao: z.enum([
        "SN_PLENO",
        "SN_SUBLIMITE",
        "PENDENTE",
        "PENDENTE_SUBLIMITE",
        "SOMENTE_RECEITA",
      ]),
    }),
    resolucaoAliquotas: z
      .object({
        fatorR: z.boolean().nullable(),
        indSublimite: z.boolean(),
        itens: z.array(ResolucaoAliquotaItemSchema),
        avisos: z.array(z.string()),
      })
      .optional(),
    objetos: z.array(ObjetoSimplesSchema),
    total: z
      .object({
        vRBSNtot: z.string().optional(),
        vBC: z.string().optional(),
        vIBSSNtot: z.string().optional(),
        vIBSSNtotPendSusp: z.string().optional(),
        vCBSSNtot: z.string().optional(),
        vCBSSNtotPendSusp: z.string().optional(),
        totalIs: z.string().optional(),
        totalTributos: z.string().optional(),
      })
      .optional(),
    pgdasD: CoberturaPgdasDSchema,
    versaoTabelas: z.string().optional().meta({ description: "Código da Versão na Receita." }),
  })
  .meta({ id: "SimulacaoSimples" });

export type AtividadeSimples = z.infer<typeof AtividadeSimplesSchema>;
export type ClassificacaoSimples = z.infer<typeof ClassificacaoSimplesSchema>;
export type SimulacaoSimples = z.infer<typeof SimulacaoSimplesSchema>;
export type SimulacaoSimplesEntrada = z.infer<typeof SimulacaoSimplesEntradaSchema>;
