import { z } from "zod";
import { ClassificacaoSchema } from "./classificacao.ts";

const descricaoAvulsa = z
  .string()
  .trim()
  .min(1, "Informe a descrição")
  .max(500, "A descrição tem no máximo 500 caracteres");
const codigoAvulsa = z
  .string()
  .trim()
  .max(20)
  .nullish()
  .meta({ description: "NCM ou NBS, com ou sem máscara; vazio = só a descrição." });
const unidadeAvulsa = z
  .string()
  .trim()
  .toUpperCase()
  .min(1)
  .max(10)
  .optional()
  .meta({ example: "UN" });

export const ClassificacaoAvulsaEntradaSchema = z
  .object({
    descricao: descricaoAvulsa,
    tipo: z.enum(["mercadoria", "servico"]),
    codigo: codigoAvulsa,
    unidade: unidadeAvulsa,
  })
  .meta({ id: "ClassificacaoAvulsaEntrada" });

export const ClassificacaoAvulsaSchema = ClassificacaoSchema.omit({
  comDecisao: true,
  confirmadaPor: true,
  confirmadaEm: true,
  historico: true,
})
  .extend({
    salva: z.literal(false),
  })
  .meta({ id: "ClassificacaoAvulsa" });

export type ClassificacaoAvulsaEntrada = z.infer<typeof ClassificacaoAvulsaEntradaSchema>;
export type ClassificacaoAvulsa = z.infer<typeof ClassificacaoAvulsaSchema>;
