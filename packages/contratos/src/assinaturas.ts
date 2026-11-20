import { z } from "zod";

export const EstadoDaAssinaturaSchema = z
  .enum(["nenhuma", "ativa", "cancelada", "pagamento_pendente"])
  .meta({
    id: "EstadoDaAssinatura",
    description:
      "`nenhuma`: sem Assinatura vigente (inclui a encerrada). `cancelada`: o Pro segue até o fim do período pago. `pagamento_pendente`: o pagamento falhou e o Pro segue até o prazo de tolerância.",
  });

export const AssinaturaDaContaSchema = z
  .object({
    disponivel: z.boolean().meta({
      description: "Falso quando o Stripe não está configurado: não dá para assinar nem gerenciar.",
    }),
    estado: EstadoDaAssinaturaSchema,
    proximaCobranca: z.iso.date().nullable().meta({ description: "Só em `ativa`." }),
    vigenteAte: z.iso.date().nullable().meta({ description: "Só em `cancelada`." }),
    prazoDoPagamento: z.iso.date().nullable().meta({ description: "Só em `pagamento_pendente`." }),
  })
  .meta({ id: "AssinaturaDaConta" });

export const SessaoExternaSchema = z
  .object({ url: z.url().meta({ description: "Página do Stripe para onde levar o contador." }) })
  .meta({ id: "SessaoExterna" });

export type EstadoDaAssinatura = z.infer<typeof EstadoDaAssinaturaSchema>;
export type AssinaturaDaConta = z.infer<typeof AssinaturaDaContaSchema>;
