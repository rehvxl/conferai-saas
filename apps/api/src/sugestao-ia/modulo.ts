import { z } from "zod";
import { ganchosLgpdSugestaoIa } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { opcional } from "../opcional.ts";
import { criarAnthropic } from "./anthropic.ts";
import { LIMIAR_CONFIANCA_PADRAO } from "./configuracao.ts";
import type { PortaModeloIA } from "./porta-modelo-ia.ts";
import { registrarSugestaoIa } from "./rotas.ts";
import { criarSugestaoIa, type SugestaoIa } from "./servico.ts";
import { criarModeloSimulado } from "./simulado.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    sugestaoIa: SugestaoIa;
  }
  interface DependenciasDosModulos {
    sugestaoIa?: { limiarConfianca?: number };
  }
  interface PortasObrigatorias {
    modeloIA: PortaModeloIA;
  }
}
declare module "../portas.ts" {
  interface Portas {
    modeloIA?: PortaModeloIA;
  }
}

const ambiente = z
  .object({
    NODE_ENV: opcional(z.string()),
    ANTHROPIC_API_KEY: opcional(z.string()),
    PROVEDORES_SIMULADOS: opcional(z.enum(["true", "false"]).transform((v) => v === "true")),
    GOOGLE_CLIENT_ID: opcional(z.string()),
    STRIPE_SECRET_KEY: opcional(z.string()),
    SUGESTAO_IA_LIMIAR_CONFIANCA: opcional(
      z.coerce.number().min(0).max(1).default(LIMIAR_CONFIANCA_PADRAO),
    ),
  })
  .transform((c) => {
    const provedoresSimulados =
      c.PROVEDORES_SIMULADOS ??
      (c.NODE_ENV !== "production" && !c.GOOGLE_CLIENT_ID && !c.STRIPE_SECRET_KEY);
    const usarSimulado = provedoresSimulados || !c.ANTHROPIC_API_KEY;
    return {
      ANTHROPIC_API_KEY: c.ANTHROPIC_API_KEY,
      PROVEDORES_SIMULADOS: provedoresSimulados,
      usarModeloSimulado: usarSimulado,
      SUGESTAO_IA_LIMIAR_CONFIANCA: c.SUGESTAO_IA_LIMIAR_CONFIANCA ?? LIMIAR_CONFIANCA_PADRAO,
      NODE_ENV: c.NODE_ENV,
    };
  })
  .refine((c) => !(c.NODE_ENV === "production" && c.usarModeloSimulado), {
    message:
      "Em produção é obrigatória ANTHROPIC_API_KEY e PROVEDORES_SIMULADOS desligado para sugestão por IA",
    path: ["ANTHROPIC_API_KEY"],
  });

export const moduloSugestaoIa = definirModulo({
  nome: "sugestaoIa",
  ambiente,
  portas: (env, { log }) => ({
    modeloIA: env.usarModeloSimulado
      ? criarModeloSimulado()
      : criarAnthropic({ apiKey: env.ANTHROPIC_API_KEY as string, log }),
  }),
  dependencias: (env, { log }) => {
    if (env.usarModeloSimulado) {
      log.warn("sugestão por IA em modo simulado (sem chamada à Anthropic)");
    }
    return { sugestaoIa: { limiarConfianca: env.SUGESTAO_IA_LIMIAR_CONFIANCA } };
  },
  criar: ({ sql, db, log, portas, servicos, agora, dependencias }) =>
    criarSugestaoIa({
      sql,
      db,
      log,
      tabelas: servicos.tabelas,
      planos: servicos.planos,
      modeloIA: portas.modeloIA,
      limiarConfianca: dependencias.sugestaoIa?.limiarConfianca,
      agora,
    }),
  rotas: (app) => registrarSugestaoIa(app),
  ...ganchosLgpdSugestaoIa,
});
