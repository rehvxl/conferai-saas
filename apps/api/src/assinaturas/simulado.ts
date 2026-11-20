import { createHmac, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import { ContaSemAssinatura, SessaoSimuladaNaoEncontrada } from "./erros.ts";
import { situacaoDaAssinatura } from "./estado.ts";
import type { PortaStripe } from "./porta-stripe.ts";
import { assinatura } from "./schema.ts";

// Stripe simulado: o modo `PROVEDORES_SIMULADOS` e os testes montam o mesmo evento assinado que o Stripe
// mandaria. A API o processa pelo mesmo caminho do webhook real, então o estado da Assinatura continua
// vindo só de evento verificado.

export const SEGREDO_SIMULADO = "whsec_simulado";
export const PRECO_SIMULADO = "price_simulado";
const DIA_S = 86_400;

export type DadosDaAssinatura = {
  contaId?: string;
  clienteId?: string;
  assinaturaId?: string;
  status?: string;
  cancelaNoFimDoPeriodo?: boolean;
  // Instantes em segundos (Unix), como o Stripe os manda.
  fimDoPeriodo?: number;
};

// Evento `customer.subscription.*` no formato do Stripe (versão nova: o fim do período vem no item).
export const eventoDeAssinatura = (
  tipo: "created" | "updated" | "deleted",
  d: DadosDaAssinatura & { id?: string; created: number },
) => ({
  id: d.id ?? `evt_${tipo}_${d.created}`,
  type: `customer.subscription.${tipo}`,
  created: d.created,
  data: {
    object: {
      id: d.assinaturaId ?? "sub_1",
      customer: d.clienteId ?? "cus_1",
      status: d.status ?? "active",
      cancel_at_period_end: d.cancelaNoFimDoPeriodo ?? false,
      items: { data: [{ current_period_end: d.fimDoPeriodo }] },
      metadata: d.contaId ? { contaId: d.contaId } : {},
    },
  },
});

// Cabeçalho `Stripe-Signature` válido para o corpo, como o Stripe (ou `stripe listen`) o monta.
export const assinarCorpo = (corpo: string, segredo: string, instante: number) =>
  `t=${instante},v1=${createHmac("sha256", segredo).update(`${instante}.${corpo}`).digest("hex")}`;

type Sessao =
  | (Parameters<PortaStripe["criarSessaoDeCheckout"]>[0] & { tipo: "checkout" })
  | (Parameters<PortaStripe["criarSessaoDoPortal"]>[0] & { tipo: "portal" });

export type AcaoDaSessao = "aprovar" | "cancelar-assinatura" | "trocar-cartao";
export type AcaoDoPainel = "falha-de-pagamento" | "fim-da-tolerancia";

export const criarStripeSimulado = ({
  db,
  urlWeb,
  webhook,
  agora = () => new Date(),
}: {
  db: ReturnType<typeof drizzle>;
  urlWeb: string;
  // Entrega do evento assinado ao processamento do webhook (`assinaturas.processarWebhook`).
  webhook: (corpo: string, cabecalhoDeAssinatura: string) => Promise<void>;
  agora?: () => Date;
}) => {
  // shortcut: sessões só em memória (somem ao reiniciar a API, que é desenvolvimento); persistir se um dia importar.
  const sessoes = new Map<string, Sessao>();
  const abrir = async (sessao: Sessao) => {
    const id = randomUUID();
    sessoes.set(id, sessao);
    return { url: `${urlWeb}/simulado/stripe/${id}` };
  };
  const porta: PortaStripe = {
    criarSessaoDeCheckout: (p) => abrir({ ...p, tipo: "checkout" }),
    criarSessaoDoPortal: (p) => abrir({ ...p, tipo: "portal" }),
    cancelarAssinatura: async (assinaturaStripeId) => {
      const [linha] = await db
        .select()
        .from(assinatura)
        .where(eq(assinatura.assinaturaStripeId, assinaturaStripeId));
      if (!linha) return;
      await disparar("deleted", { ...dadosDe(linha), status: "canceled" });
    },
  };

  const segundos = (d: Date) => Math.floor(d.getTime() / 1000);

  const disparar = async (tipo: "created" | "updated" | "deleted", dados: DadosDaAssinatura) => {
    const created = segundos(agora());
    const corpo = JSON.stringify(
      eventoDeAssinatura(tipo, { ...dados, created, id: `evt_sim_${randomUUID()}` }),
    );
    await webhook(corpo, assinarCorpo(corpo, SEGREDO_SIMULADO, created));
  };

  const vigenteDe = async (onde: ReturnType<typeof eq>) => {
    const [linha] = await db.select().from(assinatura).where(onde);
    if (!linha || !situacaoDaAssinatura(linha, agora()).vigente) throw new ContaSemAssinatura();
    return linha;
  };
  const daConta = (contaId: string) => vigenteDe(eq(assinatura.contaId, contaId));
  const doCliente = (clienteId: string) => vigenteDe(eq(assinatura.clienteId, clienteId));

  const dadosDe = (l: typeof assinatura.$inferSelect): DadosDaAssinatura => ({
    contaId: l.contaId,
    clienteId: l.clienteId,
    assinaturaId: l.assinaturaStripeId,
    status: l.status,
    cancelaNoFimDoPeriodo: l.cancelaNoFimDoPeriodo,
    fimDoPeriodo: l.periodoFim ? segundos(l.periodoFim) : undefined,
  });

  const sessao = (id: string) => {
    const s = sessoes.get(id);
    if (!s) throw new SessaoSimuladaNaoEncontrada();
    return s;
  };

  return {
    porta,

    // O que a página simulada mostra: o checkout (e-mail) ou o portal (a Assinatura da Conta).
    descrever: async (id: string) => {
      const s = sessao(id);
      if (s.tipo === "checkout")
        return {
          tipo: s.tipo,
          email: s.email,
          urlVoltar: s.urlCancelamento,
          assinatura: null,
        } as const;
      const { vigente: _, ...estado } = situacaoDaAssinatura(await doCliente(s.clienteId), agora());
      return { tipo: s.tipo, email: null, urlVoltar: s.urlRetorno, assinatura: estado } as const;
    },

    // Ações das páginas simuladas; devolvem para onde o navegador volta.
    agirNaSessao: async (id: string, acao: AcaoDaSessao) => {
      const s = sessao(id);
      if (s.tipo === "checkout") {
        if (acao !== "aprovar") throw new SessaoSimuladaNaoEncontrada();
        // Uma aprovação só: reabrir a página não cria outra Assinatura.
        sessoes.delete(id);
        await disparar("created", {
          contaId: s.contaId,
          clienteId: s.clienteId ?? `cus_sim_${randomUUID()}`,
          assinaturaId: `sub_sim_${randomUUID()}`,
          status: "active",
          fimDoPeriodo: segundos(agora()) + 30 * DIA_S,
        });
        return s.urlSucesso;
      }
      if (acao === "aprovar") throw new SessaoSimuladaNaoEncontrada();
      const linha = await doCliente(s.clienteId);
      if (acao === "cancelar-assinatura")
        await disparar("updated", { ...dadosDe(linha), cancelaNoFimDoPeriodo: true });
      else {
        // Cartão novo aprovado: cobra de novo o que falhou e a Assinatura volta ao normal.
        const emFalha = linha.status === "past_due" || linha.status === "unpaid";
        await disparar("updated", {
          ...dadosDe(linha),
          status: "active",
          ...(emFalha && { fimDoPeriodo: segundos(agora()) + 30 * DIA_S }),
        });
      }
      return s.urlRetorno;
    },

    // Painel de desenvolvimento: o que o Stripe faria sozinho, na Assinatura da Conta logada.
    agirNaAssinatura: async (contaId: string, acao: AcaoDoPainel) => {
      const dados = dadosDe(await daConta(contaId));
      // Esgotadas as tentativas de cobrança o Stripe encerra a Assinatura e a Conta volta ao Gratuito.
      if (acao === "fim-da-tolerancia") await disparar("deleted", { ...dados, status: "canceled" });
      else await disparar("updated", { ...dados, status: "past_due" });
    },
  };
};

export type StripeSimulado = ReturnType<typeof criarStripeSimulado>;
