import { z } from "zod";

const ItemParaSugestaoSchema = z
  .object({
    descricao: z.string().min(1).meta({ description: "Descrição do Item (não é logada na API)." }),
    ncm: z
      .string()
      .regex(/^\d{4}\.\d{2}\.\d{2}$/)
      .optional(),
    nbs: z
      .string()
      .regex(/^\d{9}$/)
      .optional(),
    unidade: z.string().min(1).optional(),
  })
  .meta({ id: "ItemParaSugestao" });

export const SugerirClassificacaoEntradaSchema = z
  .object({
    empresaAtendidaId: z.uuid(),
    versaoTabelasId: z.uuid(),
    item: ItemParaSugestaoSchema,
  })
  .meta({ id: "SugerirClassificacaoEntrada" });

const BaseLegalCitadaSchema = z.object({
  documento: z.string(),
  referencia: z.string(),
  trecho: z.string(),
  url: z.string().url().optional(),
});

export const SugestaoClassificacaoSchema = z
  .object({
    ncm: z
      .string()
      .regex(/^\d{4}\.\d{2}\.\d{2}$/)
      .optional(),
    nbs: z
      .string()
      .regex(/^\d{9}$/)
      .optional(),
    cst: z.string(),
    cClassTrib: z.string(),
    confianca: z.number().min(0).max(1),
    justificativa: z.string(),
    baseLegal: z.array(BaseLegalCitadaSchema),
    aRevisar: z.boolean(),
    motivoRevisao: z.string().optional(),
    versaoTabelasId: z.uuid(),
    origem: z.literal("ia"),
    modelo: z.string(),
    custoEstimadoUsd: z.number().nonnegative(),
  })
  .meta({ id: "SugestaoClassificacao" });

export type SugerirClassificacaoEntrada = z.infer<typeof SugerirClassificacaoEntradaSchema>;
export type SugestaoClassificacao = z.infer<typeof SugestaoClassificacaoSchema>;
