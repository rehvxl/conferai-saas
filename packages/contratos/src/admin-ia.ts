import { z } from "zod";
import { OrigemDoPlanoSchema, PlanoIdSchema } from "./planos.ts";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

const periodoMes = z.iso
  .date()
  .meta({ description: "Primeiro dia do mês (America/Sao_Paulo), padrão: o mês atual." });

export const AdminUsoQuerySchema = PaginacaoQuerySchema.extend({
  periodo: periodoMes.optional(),
  plano: PlanoIdSchema.optional(),
  ordem: z.enum(["uso", "custo"]).default("uso"),
});

export const ContasPorPlanoResumoSchema = z
  .object({
    gratuito: z.int().nonnegative(),
    proAssinatura: z.int().nonnegative(),
    proTeste: z.int().nonnegative(),
  })
  .meta({ id: "ContasPorPlanoResumo" });

export const ResumoUsoIaDoAdminSchema = z
  .object({
    periodo: periodoMes,
    contasPorPlano: ContasPorPlanoResumoSchema,
    totalClassificacoes: z.int().nonnegative(),
    totalChamadasIa: z.int().nonnegative(),
    custoEstimadoUsd: z
      .string()
      .meta({ description: "Soma do custo no mês (USD, texto decimal)." }),
    taxaCache: z
      .number()
      .min(0)
      .max(1)
      .meta({ description: "Fração de sugestões por IA atendidas pelo cache no mês." }),
    taxaARevisar: z
      .number()
      .min(0)
      .max(1)
      .meta({ description: "Fração das sugestões por IA marcadas a revisar no mês." }),
  })
  .meta({ id: "ResumoUsoIaDoAdmin" });

export const ContaUsoIaDoAdminSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    plano: PlanoIdSchema,
    origem: OrigemDoPlanoSchema,
    usoDeIaNoMes: z.int().nonnegative().meta({ description: "Chamadas ao modelo no mês." }),
    custoDeIaNoMes: z.string(),
    limiteDeGasto: z.string().meta({ description: "Limite efetivo em USD no mês." }),
    limiteAtingido: z.boolean(),
    orcamentoPersonalizado: z.boolean(),
  })
  .meta({ id: "ContaUsoIaDoAdmin" });

export const ListaContasUsoIaDoAdminSchema = PaginaSchema.extend({
  linhas: z.array(ContaUsoIaDoAdminSchema),
}).meta({ id: "ListaContasUsoIaDoAdmin" });

export const DiaUsoIaSchema = z
  .object({
    dia: z.iso.date(),
    chamadas: z.int().nonnegative(),
    custoUsd: z.string(),
  })
  .meta({ id: "DiaUsoIa" });

export const DetalheUsoIaDaContaSchema = z
  .object({
    contaId: z.string(),
    email: z.string(),
    periodo: periodoMes,
    plano: PlanoIdSchema,
    origem: OrigemDoPlanoSchema,
    usoDeIaNoMes: z.int().nonnegative(),
    custoDeIaNoMes: z.string(),
    limiteDeGasto: z.string(),
    limiteAtingido: z.boolean(),
    orcamentoPersonalizado: z.boolean(),
    serieDiaria: z.array(DiaUsoIaSchema),
  })
  .meta({ id: "DetalheUsoIaDaConta" });

export const AjustarOrcamentoIaSchema = z
  .object({
    limiteUsd: z.number().nonnegative().nullable().meta({
      description: "Limite em USD por mês para a Conta; nulo volta ao padrão do Plano.",
    }),
  })
  .meta({ id: "AjustarOrcamentoIa" });

export const OrcamentoIaDaContaSchema = z
  .object({
    contaId: z.string(),
    limiteDeGasto: z.string(),
    orcamentoPersonalizado: z.boolean(),
    ajustadoEm: z.iso.datetime(),
    ajustadoPor: z.string().nullable().meta({ description: "E-mail de quem ajustou." }),
  })
  .meta({ id: "OrcamentoIaDaConta" });

export const AdminUsoContaQuerySchema = z.object({
  periodo: periodoMes.optional(),
});

export type ResumoUsoIaDoAdmin = z.infer<typeof ResumoUsoIaDoAdminSchema>;
export type ListaContasUsoIaDoAdmin = z.infer<typeof ListaContasUsoIaDoAdminSchema>;
export type DetalheUsoIaDaConta = z.infer<typeof DetalheUsoIaDaContaSchema>;
