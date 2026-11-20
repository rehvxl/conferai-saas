import { z } from "zod";
import { AssinaturaDaContaSchema } from "./assinaturas.ts";

// Rotas do modo de provedores simulados (`PROVEDORES_SIMULADOS`, só em desenvolvimento). Não existem em produção.

export const AutorizarGoogleSimuladoSchema = z
  .object({
    email: z.email(),
    emailVerificado: z.boolean(),
    nome: z.string().trim().min(1).max(100).optional(),
    state: z.string().min(1).meta({ description: "O `state` da URL de consentimento simulada." }),
  })
  .meta({ id: "AutorizarGoogleSimulado" });

export const RetornoSimuladoSchema = z
  .object({ url: z.url().meta({ description: "Para onde o navegador volta." }) })
  .meta({ id: "RetornoSimulado" });

export const SessaoStripeSimuladaSchema = z
  .object({
    tipo: z.enum(["checkout", "portal"]),
    email: z.string().nullable().meta({ description: "E-mail da Conta; só no checkout." }),
    urlVoltar: z.url().meta({ description: "Cancelar o checkout ou sair do portal." }),
    assinatura: AssinaturaDaContaSchema.omit({ disponivel: true })
      .nullable()
      .meta({ description: "Assinatura da Conta no portal; `null` no checkout." }),
  })
  .meta({ id: "SessaoStripeSimulada" });

export const AcaoDaSessaoSimuladaSchema = z
  .enum(["aprovar", "cancelar-assinatura", "trocar-cartao"])
  .meta({
    id: "AcaoDaSessaoSimulada",
    description: "`aprovar` vale no checkout; as outras duas, no portal do assinante.",
  });

export const AcaoDoPainelSimuladoSchema = z
  .enum(["falha-de-pagamento", "fim-da-tolerancia"])
  .meta({ id: "AcaoDoPainelSimulado" });

export type AutorizarGoogleSimulado = z.infer<typeof AutorizarGoogleSimuladoSchema>;
export type AcaoDaSessaoSimulada = z.infer<typeof AcaoDaSessaoSimuladaSchema>;
export type AcaoDoPainelSimulado = z.infer<typeof AcaoDoPainelSimuladoSchema>;
export type SessaoStripeSimulada = z.infer<typeof SessaoStripeSimuladaSchema>;
