import { z } from "zod";

// Corpo de erro RFC 9457 (`application/problem+json`) com as extensões do Conferai.
export const ProblemaSchema = z
  .object({
    type: z.string().meta({ example: "urn:conferai:problema:recurso_nao_encontrado" }),
    title: z.string().meta({ example: "Recurso não encontrado" }),
    status: z.number().int(),
    detail: z.string().optional(),
    codigo: z.string().meta({ description: "Código estável do erro, para o cliente tratar." }),
    idRequisicao: z.string().optional(),
    campos: z
      .array(z.object({ caminho: z.string(), mensagem: z.string() }))
      .optional()
      .meta({ description: "Campos inválidos, quando o erro é de validação." }),
    erros: z
      .array(
        z.object({
          codigo: z.string().meta({ example: "VSN-002" }),
          titulo: z.string(),
          caminho: z.string().meta({ example: "#/itens/0/baseCalculo" }),
          detalhe: z.string(),
        }),
      )
      .optional()
      .meta({
        description: "Erros do cálculo, quando a Simulação é recusada (um por regra violada).",
      }),
    // Extensões do erro `limite_do_plano_atingido`.
    recurso: z.string().optional(),
    plano: z.string().optional(),
    limite: z.number().int().optional(),
    usadas: z.number().int().optional(),
  })
  .meta({ id: "Problema" });

export type Problema = z.infer<typeof ProblemaSchema>;
