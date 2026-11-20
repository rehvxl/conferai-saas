import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { WebhookInvalido } from "./erros.ts";

// Mesma tolerância de relógio que o Stripe recomenda: repetir um evento antigo capturado não vale.
const TOLERANCIA_DO_RELOGIO_S = 300;

// Confere o cabeçalho `Stripe-Signature` (`t=...,v1=...`) sobre o corpo bruto, como o SDK do Stripe faz.
// Rodar `stripe listen` imprime o segredo (`whsec_...`) usado aqui no desenvolvimento.
export const verificarAssinaturaDoWebhook = (
  corpo: string,
  cabecalho: string | undefined,
  segredo: string,
  agora: Date,
) => {
  const partes = (cabecalho ?? "").split(",").map((p) => p.split("=") as [string, string]);
  const instante = Number(partes.find(([k]) => k === "t")?.[1]);
  const esperada = createHmac("sha256", segredo).update(`${instante}.${corpo}`).digest();
  const confere = partes
    .filter(([k]) => k === "v1")
    .some(([, v]) => {
      const recebida = Buffer.from(v ?? "", "hex");
      return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
    });
  if (!Number.isFinite(instante) || !confere) throw new WebhookInvalido();
  if (Math.abs(agora.getTime() / 1000 - instante) > TOLERANCIA_DO_RELOGIO_S)
    throw new WebhookInvalido();
};

const epoch = z.number().int().positive();

// O recorte do evento do Stripe que usamos; o resto do payload é ignorado de propósito.
const esquemaDeAssinatura = z.object({
  id: z.string(),
  customer: z.string(),
  status: z.string(),
  cancel_at_period_end: z.boolean().optional(),
  cancel_at: epoch.nullish(),
  // Versões novas da API do Stripe movem o fim do período para o item da Assinatura.
  current_period_end: epoch.optional(),
  items: z.object({ data: z.array(z.object({ current_period_end: epoch.optional() })) }).optional(),
  metadata: z.record(z.string(), z.string()).optional(),
});

export const esquemaDoEvento = z.object({
  id: z.string(),
  type: z.string(),
  created: epoch,
  data: z.object({ object: z.unknown() }),
});

export const lerAssinaturaDoEvento = (objeto: unknown) => {
  const s = esquemaDeAssinatura.safeParse(objeto);
  if (!s.success) throw new WebhookInvalido();
  const d = s.data;
  const fim = d.items?.data[0]?.current_period_end ?? d.current_period_end ?? d.cancel_at ?? null;
  return {
    id: d.id,
    clienteId: d.customer,
    status: d.status,
    cancelaNoFimDoPeriodo: Boolean(d.cancel_at_period_end || d.cancel_at),
    periodoFim: fim === null ? null : new Date(fim * 1000),
    contaId: d.metadata?.contaId,
  };
};
