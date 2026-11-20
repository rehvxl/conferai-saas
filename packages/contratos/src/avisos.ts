import { z } from "zod";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

export const TipoDeAvisoSchema = z
  .enum(["nova_versao_afeta_itens", "tarefa_concluida"])
  .meta({ id: "TipoDeAviso" });

export const ReferenciaDoAvisoSchema = z
  .object({
    versaoId: z
      .uuid()
      .optional()
      .meta({ description: "Versão das tabelas, quando o aviso é de nova Versão." }),
    empresaId: z
      .string()
      .optional()
      .meta({ description: "Empresa atendida, quando o aviso é de uma tarefa." }),
    itemId: z.string().optional(),
    quantidadeItens: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .meta({ description: "Itens confirmados afetados (nova Versão)." }),
    quantidadeEmpresas: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .meta({ description: "Empresas atendidas com Itens afetados (nova Versão)." }),
  })
  .meta({ id: "ReferenciaDoAviso" });

export const AvisoSchema = z
  .object({
    id: z.string(),
    tipo: TipoDeAvisoSchema,
    titulo: z.string(),
    corpo: z.string().meta({ description: "Resumo curto para a lista da central." }),
    referencia: ReferenciaDoAvisoSchema,
    lido: z.boolean(),
    criadoEm: z.iso.datetime(),
  })
  .meta({ id: "Aviso" });

export const AvisosQuerySchema = PaginacaoQuerySchema.extend({
  lidos: z.coerce
    .number()
    .int()
    .min(0)
    .max(1)
    .optional()
    .meta({ description: "0 = só não lidos; 1 = só lidos; omitido = todos." }),
  tipo: TipoDeAvisoSchema.optional(),
});

export const ListaDeAvisosSchema = z
  .object({
    avisos: z.array(AvisoSchema),
    paginacao: PaginaSchema,
  })
  .meta({ id: "ListaDeAvisos" });

export const ContagemDeAvisosNaoLidosSchema = z
  .object({
    total: z.number().int().nonnegative(),
  })
  .meta({ id: "ContagemDeAvisosNaoLidos" });

export const CampoAfetadoNoItemSchema = z.object({
  campo: z.enum(["ncm_nbs", "c_class_trib"]),
  tipo: z.enum(["alterado", "removido"]),
});

export const ItemAfetadoPeloAvisoSchema = z
  .object({
    itemId: z.string(),
    empresaId: z.string(),
    mudancas: z.array(CampoAfetadoNoItemSchema),
  })
  .meta({ id: "ItemAfetadoPeloAviso" });

export const ItensAfetadosPeloAvisoSchema = z
  .object({
    itens: z.array(ItemAfetadoPeloAvisoSchema),
  })
  .meta({ id: "ItensAfetadosPeloAviso" });

export type TipoDeAviso = z.infer<typeof TipoDeAvisoSchema>;
export type Aviso = z.infer<typeof AvisoSchema>;
export type ListaDeAvisos = z.infer<typeof ListaDeAvisosSchema>;
export type ItemAfetadoPeloAviso = z.infer<typeof ItemAfetadoPeloAvisoSchema>;
