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

export type VersaoTabelasResumo = z.infer<typeof VersaoTabelasResumoSchema>;
export type BuscaTabelasQuery = z.infer<typeof BuscaTabelasQuerySchema>;
export type NcmResumo = z.infer<typeof NcmResumoSchema>;
export type NcmDetalhe = z.infer<typeof NcmDetalheSchema>;
export type NbsResumo = z.infer<typeof NbsResumoSchema>;
export type NbsDetalhe = z.infer<typeof NbsDetalheSchema>;
export type CstResumo = z.infer<typeof CstResumoSchema>;
export type CClassTribResumo = z.infer<typeof CClassTribResumoSchema>;
export type CClassTribDetalhe = z.infer<typeof CClassTribDetalheSchema>;
