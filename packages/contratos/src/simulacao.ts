import { z } from "zod";
import { BaseLegalDaClassificacaoSchema } from "./classificacao.ts";
import { PaginacaoQuerySchema, VersaoTabelasResumoSchema } from "./tabelas.ts";

export const EstadoClassificacaoNoItemSchema = z
  .enum(["confirmada", "sugerida", "a-revisar"])
  .meta({ id: "EstadoClassificacaoNoItem" });

const decimalPositivo = z
  .string()
  .regex(/^\d+(\.\d+)?$/, "Deve ser um decimal positivo, com ponto.");

export const AliquotasNominaisSchema = z
  .object({
    cbs: decimalPositivo.optional(),
    ibsEstadual: decimalPositivo.optional(),
    ibsMunicipal: decimalPositivo.optional(),
    impostoSeletivo: z
      .object({
        adValorem: decimalPositivo.optional(),
        adRem: decimalPositivo.optional(),
      })
      .optional(),
  })
  .meta({ id: "AliquotasNominaisDaSimulacao" });

export const EnteGovernamentalSchema = z
  .enum([
    "UNIAO",
    "ESTADO",
    "DISTRITO_FEDERAL",
    "MUNICIPIO",
    "CONSORCIO_PUBLICO",
    "COMITE_GESTOR_IBS",
  ])
  .meta({ id: "EnteGovernamental" });

export const ImpostoSeletivoEntradaSchema = z
  .object({
    cst: z.string().min(1),
    cClassTrib: z.string().min(1),
    baseCalculo: decimalPositivo.optional(),
    quantidade: decimalPositivo.optional(),
    unidade: z.string().optional(),
    impostoInformado: decimalPositivo.optional(),
  })
  .meta({ id: "ImpostoSeletivoEntrada" });

export const ItemCatalogoSimulacaoSchema = z
  .object({
    itemId: z.string().min(1),
    valor: decimalPositivo.meta({ description: "Valor unitário da operação, em reais." }),
    quantidade: decimalPositivo.default("1"),
    tpDoc: z.number().int().optional(),
    unidade: z.string().optional(),
    aliquotasNominais: AliquotasNominaisSchema.optional(),
    enteGovernamental: EnteGovernamentalSchema.optional(),
    impostoSeletivo: ImpostoSeletivoEntradaSchema.optional(),
    tributacaoRegular: z.object({ cst: z.string(), cClassTrib: z.string() }).optional(),
  })
  .meta({ id: "ItemCatalogoSimulacao" });

export const ItemAvulsoSimulacaoSchema = z
  .object({
    descricao: z.string().min(1).max(500).optional(),
    ncm: z
      .string()
      .regex(/^\d{8}$/)
      .optional(),
    nbs: z
      .string()
      .regex(/^\d{9}$/)
      .optional(),
    cst: z.string().min(1),
    cClassTrib: z.string().min(1),
    valor: decimalPositivo,
    quantidade: decimalPositivo.default("1"),
    unidade: z.string().optional(),
    tpDoc: z.number().int().optional(),
    aliquotasNominais: AliquotasNominaisSchema.optional(),
    enteGovernamental: EnteGovernamentalSchema.optional(),
    impostoSeletivo: ImpostoSeletivoEntradaSchema.optional(),
    tributacaoRegular: z.object({ cst: z.string(), cClassTrib: z.string() }).optional(),
  })
  .refine((i) => (i.ncm ? 1 : 0) + (i.nbs ? 1 : 0) === 1, {
    message: "Informe exatamente um entre NCM (8 dígitos) ou NBS (9 dígitos).",
  })
  .meta({ id: "ItemAvulsoSimulacao" });

export const ItemSimulacaoEntradaSchema = z
  .union([ItemCatalogoSimulacaoSchema, ItemAvulsoSimulacaoSchema])
  .meta({ id: "ItemSimulacaoEntrada" });

export const EntradaSimulacaoSchema = z
  .object({
    dataOperacao: z.iso.date(),
    uf: z.string().length(2),
    municipio: z.string().min(1).max(120),
    versaoTabelasId: z.uuid().optional(),
    aliquotasNominais: AliquotasNominaisSchema.optional(),
    itens: z.array(ItemSimulacaoEntradaSchema).min(1).max(200),
  })
  .meta({ id: "EntradaSimulacao" });

export const PassoMemoriaCalculoSchema = z
  .object({
    passo: z.string(),
    expressao: z.string(),
    resultado: z.string(),
  })
  .meta({ id: "PassoMemoriaCalculo" });

export const MemoriaTributoItemSchema = z
  .object({
    baseCalculo: z.string(),
    aliquota: z.string(),
    percentualReducao: z.string().nullable(),
    aliquotaEfetiva: z.string().nullable(),
    percentualDiferimento: z.string().nullable(),
    valorDiferimento: z.string().nullable(),
    tributoCalculado: z.string(),
    tributoDevido: z.string(),
    passos: z.array(PassoMemoriaCalculoSchema),
  })
  .meta({ id: "MemoriaTributoItem" });

export const MemoriaImpostoSeletivoItemSchema = z
  .object({
    cst: z.string(),
    cClassTrib: z.string(),
    baseCalculo: z.string(),
    aliquotaAdValorem: z.string().nullable(),
    aliquotaAdRem: z.string().nullable(),
    quantidade: z.string().nullable(),
    unidade: z.string().nullable(),
    valor: z.string().nullable(),
    passos: z.array(PassoMemoriaCalculoSchema),
  })
  .meta({ id: "MemoriaImpostoSeletivoItem" });

export const MemoriaCalculoItemSchema = z
  .object({
    versaoTabelas: z.string().nullable(),
    classificacaoId: z.number().int(),
    quantidade: z.string(),
    unidade: z.string(),
    cbs: MemoriaTributoItemSchema,
    ibsEstadual: MemoriaTributoItemSchema,
    ibsMunicipal: MemoriaTributoItemSchema,
    impostoSeletivo: MemoriaImpostoSeletivoItemSchema.nullable(),
  })
  .meta({ id: "MemoriaCalculoItem" });

export const TributoResultadoSchema = z
  .object({
    aliquota: z.string(),
    percentualReducao: z.string().nullable(),
    aliquotaEfetiva: z.string().nullable(),
    diferimento: z.object({ percentual: z.string(), valor: z.string() }).nullable(),
    tributoDevido: z.string(),
  })
  .meta({ id: "TributoResultado" });

export const ResultadoItemSimulacaoSchema = z
  .object({
    indice: z.number().int().nonnegative(),
    itemId: z.string().optional(),
    descricao: z.string().optional(),
    ncm: z.string().optional(),
    nbs: z.string().optional(),
    cst: z.string(),
    cClassTrib: z.string(),
    quantidade: z.string(),
    valor: z.string(),
    baseCalculo: z.string(),
    estadoClassificacao: EstadoClassificacaoNoItemSchema.nullable(),
    classificacaoNaoConfirmada: z.boolean(),
    baseLegal: BaseLegalDaClassificacaoSchema.nullable(),
    cbs: TributoResultadoSchema,
    ibsEstadual: TributoResultadoSchema,
    ibsMunicipal: TributoResultadoSchema,
    ibs: z.string(),
    impostoSeletivo: z.string().nullable(),
    memoriaCalculo: MemoriaCalculoItemSchema,
  })
  .meta({ id: "ResultadoItemSimulacao" });

export const TotaisSimulacaoSchema = z
  .object({
    baseCalculo: z.string(),
    cbs: z.string(),
    ibsEstadual: z.string(),
    ibsMunicipal: z.string(),
    ibs: z.string(),
    impostoSeletivo: z.string(),
    devido: z.string(),
  })
  .meta({ id: "TotaisSimulacao" });

export const ResultadoSimulacaoSchema = z
  .object({
    itens: z.array(ResultadoItemSimulacaoSchema),
    totais: TotaisSimulacaoSchema,
    classificacaoNaoConfirmada: z.boolean(),
    versao: VersaoTabelasResumoSchema,
  })
  .meta({ id: "ResultadoSimulacao" });

export const SimulacaoSchema = z
  .object({
    id: z.string(),
    empresaId: z.string().nullable(),
    numero: z.number().int().nonnegative().meta({
      description: "Sequência por Empresa atendida; 0 na Simulação avulsa, que não é gravada.",
    }),
    criadaEm: z.iso.datetime(),
    salva: z.boolean(),
    simulacaoOriginalId: z.string().nullable(),
    entrada: EntradaSimulacaoSchema,
    resultado: ResultadoSimulacaoSchema,
  })
  .meta({ id: "Simulacao" });

export const ListaSimulacoesSchema = z
  .object({
    simulacoes: z.array(
      z.object({
        id: z.string(),
        numero: z.number().int().positive(),
        criadaEm: z.iso.datetime(),
        dataOperacao: z.iso.date(),
        versao: VersaoTabelasResumoSchema,
        uf: z.string().length(2),
        totalItens: z.number().int().nonnegative(),
        classificacaoNaoConfirmada: z.boolean(),
        totais: TotaisSimulacaoSchema,
      }),
    ),
    totalSalvas: z.number().int().nonnegative().meta({
      description: "Simulações gravadas da Empresa atendida, sem o filtro da busca.",
    }),
    paginacao: z.object({
      pagina: z.number().int().positive(),
      tamanhoPagina: z.number().int().positive(),
      totalItens: z.number().int().nonnegative(),
      totalPaginas: z.number().int().nonnegative(),
    }),
  })
  .meta({ id: "ListaSimulacoes" });

export const SimulacoesQuerySchema = PaginacaoQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional().meta({
    description: "Número da Simulação ou parte da descrição de um Item.",
  }),
  desatualizadas: z.enum(["1"]).optional().meta({
    description: "`1`: só as Simulações de uma Versão das tabelas anterior à vigente.",
  }),
}).meta({ id: "SimulacoesQuery" });

export const IdSimulacaoExportacaoSchema = z
  .object({ simulacaoId: z.string().min(1) })
  .meta({ id: "IdSimulacaoExportacao" });

export const DiferencaTributoSchema = z.object({
  antes: z.string(),
  depois: z.string(),
  diferenca: z.string(),
});

export const DiferencaItemSimulacaoSchema = z.object({
  indice: z.number().int().nonnegative(),
  itemId: z.string().optional(),
  cbs: DiferencaTributoSchema,
  ibs: DiferencaTributoSchema,
  impostoSeletivo: DiferencaTributoSchema,
});

export const ComparacaoSimulacaoSchema = z
  .object({
    original: SimulacaoSchema,
    refeita: SimulacaoSchema,
    itens: z.array(DiferencaItemSimulacaoSchema),
    totais: z.object({
      cbs: DiferencaTributoSchema,
      ibs: DiferencaTributoSchema,
      impostoSeletivo: DiferencaTributoSchema,
      devido: DiferencaTributoSchema,
    }),
  })
  .meta({ id: "ComparacaoSimulacao" });

export type SimulacoesQuery = z.infer<typeof SimulacoesQuerySchema>;
export type EntradaSimulacao = z.infer<typeof EntradaSimulacaoSchema>;
export type ResultadoSimulacao = z.infer<typeof ResultadoSimulacaoSchema>;
export type Simulacao = z.infer<typeof SimulacaoSchema>;
export type ListaSimulacoes = z.infer<typeof ListaSimulacoesSchema>;
export type ComparacaoSimulacao = z.infer<typeof ComparacaoSimulacaoSchema>;
