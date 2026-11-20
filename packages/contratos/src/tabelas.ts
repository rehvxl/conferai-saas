import { z } from "zod";

export const PaginacaoQuerySchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanhoPagina: z.coerce.number().int().min(1).max(100).default(20),
});

export const VersaoTabelasQuerySchema = z.object({
  versaoId: z.uuid().optional().meta({ description: "Versão consultada; padrão: a vigente." }),
  em: z.iso
    .date()
    .optional()
    .meta({ description: "Data civil para resolver a Versão vigente nessa data." }),
});

export const BuscaTabelasQuerySchema = PaginacaoQuerySchema.merge(VersaoTabelasQuerySchema).extend({
  busca: z.string().trim().min(1).optional(),
});

export const VersaoTabelasResumoSchema = z
  .object({
    id: z.uuid(),
    rotulo: z.string().meta({ example: "Versão 00" }),
    sequencia: z.number().int().nonnegative(),
    dataPublicacao: z.iso.date(),
    codigoReceita: z.string().meta({ example: "V0073" }),
    vigente: z.boolean(),
  })
  .meta({ id: "VersaoTabelasResumo" });

export const ListaVersoesTabelasSchema = z
  .object({
    versoes: z.array(VersaoTabelasResumoSchema),
  })
  .meta({ id: "ListaVersoesTabelas" });

export const PaginaSchema = z.object({
  pagina: z.number().int().positive(),
  tamanhoPagina: z.number().int().positive(),
  totalItens: z.number().int().nonnegative(),
  totalPaginas: z.number().int().nonnegative(),
});

export const VigenciaSchema = z.object({
  inicioVigencia: z.iso.date(),
  fimVigencia: z.iso.date().nullable(),
});

export const NcmResumoSchema = z
  .object({
    codigo: z.string().meta({ example: "01012100" }),
    descricao: z.string(),
    vigencia: VigenciaSchema,
    fundamentacaoLegalResumo: z.string().nullable(),
  })
  .meta({ id: "NcmResumo" });

export const ListaNcmSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    paginacao: PaginaSchema,
    itens: z.array(NcmResumoSchema),
  })
  .meta({ id: "ListaNcm" });

export const ClassificacaoVinculadaSchema = z.object({
  codigo: z.string().meta({ description: "cClassTrib" }),
  descricao: z.string(),
  situacaoCodigo: z.string().meta({ description: "CST" }),
  fundamentacaoLegal: z.string(),
  vigencia: VigenciaSchema,
});

export const NcmDetalheSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    codigo: z.string(),
    descricao: z.string(),
    vigencia: VigenciaSchema,
    classificacoes: z.array(ClassificacaoVinculadaSchema),
  })
  .meta({ id: "NcmDetalhe" });

export const NbsResumoSchema = z
  .object({
    codigo: z.string(),
    descricao: z.string(),
    lc116: z.string().nullable(),
    vigencia: VigenciaSchema,
    fundamentacaoLegalResumo: z.string().nullable(),
  })
  .meta({ id: "NbsResumo" });

export const ListaNbsSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    paginacao: PaginaSchema,
    itens: z.array(NbsResumoSchema),
  })
  .meta({ id: "ListaNbs" });

export const NbsDetalheSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    codigo: z.string(),
    descricao: z.string(),
    lc116: z.string().nullable(),
    vigencia: VigenciaSchema,
    classificacoes: z.array(ClassificacaoVinculadaSchema),
  })
  .meta({ id: "NbsDetalhe" });

export const CstResumoSchema = z
  .object({
    codigo: z.string(),
    descricao: z.string(),
    vigencia: VigenciaSchema,
  })
  .meta({ id: "CstResumo" });

export const ListaCstSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    paginacao: PaginaSchema,
    itens: z.array(CstResumoSchema),
  })
  .meta({ id: "ListaCst" });

export const CClassTribResumoSchema = z
  .object({
    codigo: z.string(),
    descricao: z.string(),
    situacaoCodigo: z.string(),
    tipoAliquota: z.string(),
    fundamentacaoLegal: z.string(),
    vigencia: VigenciaSchema,
  })
  .meta({ id: "CClassTribResumo" });

export const ListaCClassTribSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    paginacao: PaginaSchema,
    itens: z.array(CClassTribResumoSchema),
  })
  .meta({ id: "ListaCClassTrib" });

export const AliquotaPublicadaSchema = z.object({
  tributo: z.enum(["cbs", "ibs_estadual", "ibs_municipal"]),
  valor: z.string().nullable(),
  vigencia: VigenciaSchema,
});

export const CClassTribDetalheSchema = z
  .object({
    versao: VersaoTabelasResumoSchema,
    codigo: z.string(),
    descricao: z.string(),
    situacaoCodigo: z.string(),
    situacaoDescricao: z.string(),
    tipoAliquota: z.string(),
    fundamentacaoLegal: z.string(),
    vigencia: VigenciaSchema,
    aliquotas: z.array(AliquotaPublicadaSchema),
  })
  .meta({ id: "CClassTribDetalhe" });

export const TabelaComparadaSchema = z.enum(["ncm", "nbs", "cst", "cclasstrib"]);

export const TotaisDeMudancasSchema = z.object({
  acrescentados: z.number().int().nonnegative(),
  removidos: z.number().int().nonnegative(),
  alterados: z.number().int().nonnegative(),
});

export const CampoAlteradoSchema = z.object({
  rotulo: z.string().meta({ example: "Vigente até" }),
  antes: z
    .string()
    .nullable()
    .meta({ description: "Texto para leitura; nulo se o campo não existia." }),
  depois: z
    .string()
    .nullable()
    .meta({ description: "Texto para leitura; nulo se o campo deixou de existir." }),
});

export const MudancaDeCodigoSchema = z
  .object({
    codigo: z.string(),
    tipo: z.enum(["acrescentado", "removido", "alterado"]),
    descricao: z
      .string()
      .meta({ description: "Descrição do código (a nova, ou a antiga se removido)." }),
    campos: z
      .array(CampoAlteradoSchema)
      .meta({ description: "Só no tipo `alterado`: o que mudou, campo a campo." }),
  })
  .meta({ id: "MudancaDeCodigo" });

export const MudancasDaTabelaSchema = z.object({
  tabela: TabelaComparadaSchema,
  totais: TotaisDeMudancasSchema,
  mudancas: z.array(MudancaDeCodigoSchema),
  truncado: z.boolean().meta({
    description: "Verdadeiro quando há mais mudanças do que as listadas; os totais são completos.",
  }),
});

export const ResumoDeDiferencasSchema = z.object({
  totais: TotaisDeMudancasSchema,
  tabelas: z.array(MudancasDaTabelaSchema),
});

export const DiferencasQuerySchema = z.object({
  de: z.uuid().meta({ description: "Versão de partida (o antes)." }),
  para: z.uuid().meta({ description: "Versão de chegada (o depois)." }),
});

export const DiferencasEntreVersoesSchema = ResumoDeDiferencasSchema.extend({
  de: VersaoTabelasResumoSchema,
  para: VersaoTabelasResumoSchema,
}).meta({ id: "DiferencasEntreVersoes" });

export const MudancaNoHistoricoSchema = MudancaDeCodigoSchema.extend({
  versao: VersaoTabelasResumoSchema.meta({ description: "A Versão em que o código mudou." }),
  versaoAnterior: VersaoTabelasResumoSchema.meta({
    description: "A Versão guardada logo antes dela.",
  }),
});

export const HistoricoDoCodigoSchema = z
  .object({
    codigo: z.string(),
    mudancas: z.array(MudancaNoHistoricoSchema).meta({
      description:
        "Da mais nova para a mais antiga; a primeira Versão guardada é só ponto de partida.",
    }),
  })
  .meta({ id: "HistoricoDoCodigo" });

export const EstadoDaSincronizacaoSchema = z
  .object({
    ultimaSincronizacaoEm: z.iso.datetime().nullable().meta({
      description:
        "Instante da última sincronização bem-sucedida; sem nenhuma, o da carga da Versão mais recente.",
    }),
    ultimaFalhaEm: z.iso.datetime().nullable().meta({
      description: "Falha mais recente ainda sem sincronização bem-sucedida depois dela.",
    }),
    desatualizada: z.boolean().meta({
      description: "Sem sincronização bem-sucedida há mais de 48 horas (a sincronização é diária).",
    }),
  })
  .meta({ id: "EstadoDaSincronizacao" });

export type VersaoTabelasResumo = z.infer<typeof VersaoTabelasResumoSchema>;
export type BuscaTabelasQuery = z.infer<typeof BuscaTabelasQuerySchema>;
export type NcmResumo = z.infer<typeof NcmResumoSchema>;
export type NcmDetalhe = z.infer<typeof NcmDetalheSchema>;
export type NbsResumo = z.infer<typeof NbsResumoSchema>;
export type NbsDetalhe = z.infer<typeof NbsDetalheSchema>;
export type CstResumo = z.infer<typeof CstResumoSchema>;
export type CClassTribResumo = z.infer<typeof CClassTribResumoSchema>;
export type CClassTribDetalhe = z.infer<typeof CClassTribDetalheSchema>;
export type DiferencasEntreVersoes = z.infer<typeof DiferencasEntreVersoesSchema>;
export type ResumoDeDiferencas = z.infer<typeof ResumoDeDiferencasSchema>;
export type MudancaDeCodigo = z.infer<typeof MudancaDeCodigoSchema>;
export type HistoricoDoCodigo = z.infer<typeof HistoricoDoCodigoSchema>;
export type EstadoDaSincronizacao = z.infer<typeof EstadoDaSincronizacaoSchema>;
