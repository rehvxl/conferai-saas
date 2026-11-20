import { z } from "zod";
import { AssinaturaDaContaSchema } from "./assinaturas.ts";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

export const PlanoIdSchema = z.enum(["gratuito", "pro"]).meta({ id: "PlanoId" });
export const OrigemDoPlanoSchema = z.enum(["nenhuma", "teste", "assinatura"]).meta({
  id: "OrigemDoPlano",
  description: "`nenhuma` é o Gratuito; `teste` é Conta de teste (Plano concedido sem Assinatura).",
});

export const RecursoMedidoSchema = z.enum(["classificacao", "simulacao"]).meta({
  id: "RecursoMedido",
  description: "Recursos com consumo mensal contado no servidor.",
});

export const SituacaoDoLimiteSchema = z.enum(["normal", "proximo", "atingido"]).meta({
  id: "SituacaoDoLimite",
  description: "`proximo` a partir de 80% do limite; `atingido` quando o uso alcança o limite.",
});

export const UsoDoRecursoSchema = z
  .object({
    usadas: z.int().min(0),
    limite: z.int().positive().nullable().meta({ description: "Nulo: sem limite no Plano." }),
    situacao: SituacaoDoLimiteSchema,
  })
  .meta({ id: "UsoDoRecurso" });

export const ConcessaoAtualSchema = z
  .object({
    concedidaEm: z.iso.datetime(),
    fimEm: z.iso.date().nullable(),
    motivo: z.string(),
  })
  .meta({ id: "ConcessaoAtual" });

export const PlanoDaContaSchema = z
  .object({
    plano: PlanoIdSchema,
    origem: OrigemDoPlanoSchema,
    concessao: ConcessaoAtualSchema.nullable(),
    assinatura: AssinaturaDaContaSchema,
    uso: z.object({
      empresas: UsoDoRecursoSchema,
      classificacoes: UsoDoRecursoSchema,
      simulacoes: UsoDoRecursoSchema,
      renovaEm: z.iso
        .date()
        .meta({ description: "Primeiro dia do próximo mês (America/Sao_Paulo)." }),
    }),
  })
  .meta({ id: "PlanoDaConta" });

// ---- Administração (AD1) -----------------------------------------------------------------------

export const ContasDoAdminQuerySchema = PaginacaoQuerySchema.extend({
  q: z.string().trim().min(1).optional().meta({ description: "Parte do e-mail da Conta." }),
  plano: PlanoIdSchema.optional(),
  origem: z.enum(["teste", "assinatura"]).optional(),
});

export const ContaDoAdminSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    plano: PlanoIdSchema,
    origem: OrigemDoPlanoSchema,
    criadaEm: z.iso.datetime(),
  })
  .meta({ id: "ContaDoAdmin" });

export const ListaDeContasDoAdminSchema = PaginaSchema.extend({
  linhas: z.array(ContaDoAdminSchema),
}).meta({ id: "ListaDeContasDoAdmin" });

export const ConcederPlanoSchema = z
  .object({
    plano: z.enum(["pro"]),
    motivo: z.string().trim().min(1).max(500),
    fimEm: z.iso
      .date()
      .optional()
      .meta({ description: "Último dia da concessão; sem data, até revogar." }),
  })
  .meta({ id: "ConcederPlano" });

export const RevogarPlanoSchema = z
  .object({ motivo: z.string().trim().min(1).max(500) })
  .meta({ id: "RevogarPlano" });

export const EventoDeConcessaoSchema = z
  .object({
    em: z.iso.datetime(),
    contaId: z.string(),
    contaEmail: z.string().nullable(),
    acao: z.enum(["concedida", "revogada"]),
    plano: PlanoIdSchema,
    motivo: z.string(),
    fimEm: z.iso.date().nullable(),
    por: z.string().nullable().meta({ description: "E-mail de quem concedeu ou revogou." }),
  })
  .meta({ id: "EventoDeConcessao" });

export const HistoricoDeConcessoesSchema = z
  .object({ eventos: z.array(EventoDeConcessaoSchema) })
  .meta({ id: "HistoricoDeConcessoes" });

export type PlanoId = z.infer<typeof PlanoIdSchema>;
export type OrigemDoPlano = z.infer<typeof OrigemDoPlanoSchema>;
export type RecursoMedido = z.infer<typeof RecursoMedidoSchema>;
export type UsoDoRecurso = z.infer<typeof UsoDoRecursoSchema>;
export type PlanoDaConta = z.infer<typeof PlanoDaContaSchema>;
export type ContaDoAdmin = z.infer<typeof ContaDoAdminSchema>;
export type ListaDeContasDoAdmin = z.infer<typeof ListaDeContasDoAdminSchema>;
export type EventoDeConcessao = z.infer<typeof EventoDeConcessaoSchema>;
