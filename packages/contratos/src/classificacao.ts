import { z } from "zod";

// Quem propôs a Classificação. A regra é a resposta única da tabela; a IA entra na #31.
export const OrigemDaClassificacaoSchema = z
  .enum(["regra", "ia"])
  .meta({ id: "OrigemDaClassificacao" });

// "A revisar" não é estado: é uma marca sobre a sugerida (`aRevisar`), como no `EstadoDoItem`.
export const EstadoDaClassificacaoSchema = z
  .enum(["sugerida", "confirmada"])
  .meta({ id: "EstadoDaClassificacao" });

// Cada ato do histórico, que só cresce: nada é sobrescrito. `revisada` é a revisão registrada diante de uma
// nova Versão das tabelas: a Classificação continua confirmada.
export const AcaoDaClassificacaoSchema = z
  .enum(["sugerida", "a-revisar", "corrigida", "confirmada", "reaberta", "revisada"])
  .meta({ id: "AcaoDaClassificacao" });

export const CodigosDaClassificacaoSchema = z
  .object({
    ncmNbs: z.string().meta({ description: "NCM ou NBS classificado, sem máscara." }),
    cst: z.string(),
    cClassTrib: z.string(),
  })
  .meta({ id: "CodigosDaClassificacao" });

export const VersaoDaClassificacaoSchema = z
  .object({
    id: z.string().meta({ description: "Identificador da Versão das tabelas." }),
    rotulo: z.string(),
    dataPublicacao: z.iso.date(),
  })
  .meta({ id: "VersaoDaClassificacao" });

export const ConfiancaDaClassificacaoSchema = z
  .enum(["alta", "média", "baixa"])
  .meta({ id: "ConfiancaDaClassificacao" });

export const ResumoDaClassificacaoSchema = z
  .object({
    estado: EstadoDaClassificacaoSchema,
    aRevisar: z
      .object({ motivo: z.string() })
      .nullable()
      .meta({ description: "Marca sobre a sugerida; sai ao confirmar ou corrigir." }),
    origem: OrigemDaClassificacaoSchema,
    codigos: CodigosDaClassificacaoSchema,
    versao: VersaoDaClassificacaoSchema,
    comDecisao: z.boolean().meta({
      description:
        "Já passou por ato de uma Conta (confirmar, corrigir, reabrir, revisar). O Item com Classificação assim não pode ser excluído: o histórico não se apaga.",
    }),
  })
  .meta({ id: "ResumoDaClassificacao" });

export const BaseLegalDaClassificacaoSchema = z
  .object({
    texto: z.string().meta({ description: "Fundamentação legal da tabela, como publicada." }),
    cClassTrib: z.string().meta({ description: "cClassTrib da tabela que a sustenta." }),
    trecho: z
      .object({
        referencia: z.string().meta({ example: "LC 214/2025, art. 125" }),
        texto: z.string(),
      })
      .nullable()
      .optional()
      .meta({
        description:
          "Na Classificação por regra, o caput do artigo citado pela tabela, do corpus legal; nulo quando o artigo não está no corpus.",
      }),
  })
  .meta({ id: "BaseLegalDaClassificacao" });

export const EventoDaClassificacaoSchema = z
  .object({
    em: z.iso.datetime(),
    acao: AcaoDaClassificacaoSchema,
    conta: z.string().meta({ description: "E-mail da Conta, ou a origem quando foi a regra." }),
    codigos: CodigosDaClassificacaoSchema,
    versao: VersaoDaClassificacaoSchema,
  })
  .meta({ id: "EventoDaClassificacao" });

export const ClassificacaoSchema = ResumoDaClassificacaoSchema.extend({
  baseLegal: BaseLegalDaClassificacaoSchema,
  vinculada: z.boolean().meta({
    description: "O cClassTrib existe para este NCM ou NBS na Versão das tabelas (checagem).",
  }),
  justificativa: z
    .string()
    .optional()
    .meta({ description: "Justificativa da sugestão por IA; ausente quando a origem é a regra." }),
  confianca: ConfiancaDaClassificacaoSchema.optional().meta({
    description: "Confiança da sugestão por IA; ausente quando a origem é a regra.",
  }),
  modelo: z.string().optional().meta({ description: "Modelo de IA usado na sugestão." }),
  versaoPrompt: z
    .string()
    .optional()
    .meta({ description: "Versão do prefixo fixo do prompt de IA." }),
  confirmadaPor: z.string().nullable(),
  confirmadaEm: z.iso.datetime().nullable(),
  historico: z.array(EventoDaClassificacaoSchema),
}).meta({ id: "Classificacao" });

export const CorrigirClassificacaoSchema = z
  .object({
    cClassTrib: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "O cClassTrib tem 6 dígitos. Confira na tabela."),
  })
  .meta({ id: "CorrigirClassificacao" });

export type VersaoDaClassificacao = z.infer<typeof VersaoDaClassificacaoSchema>;
export type ConfiancaDaClassificacao = z.infer<typeof ConfiancaDaClassificacaoSchema>;
export type OrigemDaClassificacao = z.infer<typeof OrigemDaClassificacaoSchema>;
export type AcaoDaClassificacao = z.infer<typeof AcaoDaClassificacaoSchema>;
export type ResumoDaClassificacao = z.infer<typeof ResumoDaClassificacaoSchema>;
export type Classificacao = z.infer<typeof ClassificacaoSchema>;

export const ProgressoClassificarTodosSchema = z
  .object({
    total: z.number().int().nonnegative(),
    feitos: z.number().int().nonnegative(),
    sugeridos: z.number().int().nonnegative(),
    aRevisar: z.number().int().nonnegative(),
    semVaga: z.number().int().nonnegative(),
    erros: z.number().int().nonnegative(),
    pendentes: z.number().int().nonnegative(),
  })
  .meta({ id: "ProgressoClassificarTodos" });

export const ParadaClassificarTodosSchema = z
  .object({
    motivo: z.enum(["limite_do_plano", "orcamento_de_ia"]),
    pendentes: z.number().int().nonnegative(),
  })
  .meta({ id: "ParadaClassificarTodos" });

export const TarefaClassificarTodosSchema = z
  .object({
    id: z.uuid(),
    status: z.enum(["pendente", "processando", "concluido", "falhou"]),
    versao: VersaoDaClassificacaoSchema,
    progresso: ProgressoClassificarTodosSchema,
    parada: ParadaClassificarTodosSchema.nullable(),
    iniciadaEm: z.iso.datetime(),
    atualizadaEm: z.iso.datetime(),
    concluidaEm: z.iso.datetime().nullable(),
  })
  .meta({ id: "TarefaClassificarTodos" });

export const IniciarClassificarTodosSchema = z
  .object({ tarefaId: z.uuid() })
  .meta({ id: "IniciarClassificarTodos" });

export type ProgressoClassificarTodos = z.infer<typeof ProgressoClassificarTodosSchema>;
export type TarefaClassificarTodos = z.infer<typeof TarefaClassificarTodosSchema>;
