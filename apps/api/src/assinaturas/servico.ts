import { eq, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { Contas } from "../contas/index.ts";
import type { Logger } from "../logs.ts";
import { dataCivil } from "../periodo.ts";
import type { Portas } from "../portas.ts";
import {
  AssinaturaIndisponivel,
  ContaJaTemAssinatura,
  ContaSemAssinatura,
  ErroDoStripe,
  WebhookInvalido,
} from "./erros.ts";
import { fimDaTolerancia, situacaoDaAssinatura } from "./estado.ts";
import type { PortaStripe } from "./porta-stripe.ts";
import { assinatura, eventoStripe } from "./schema.ts";
import { esquemaDoEvento, lerAssinaturaDoEvento, verificarAssinaturaDoWebhook } from "./webhook.ts";

type Db = ReturnType<typeof drizzle>;

export type ConfigAssinaturas = {
  precoPro: string;
  segredoDoWebhook: string;
  urlWeb: string;
};

export type DependenciasAssinaturas = {
  db: Db;
  log: Logger;
  contas: Pick<Contas, "buscarConta" | "emailsDe">;
  email: Portas["email"];
  // Sem porta ou sem configuração a Assinatura fica indisponível (o botão de assinar fica desabilitado).
  stripe?: PortaStripe;
  config?: ConfigAssinaturas;
  agora?: () => Date;
};

// Eventos do Stripe que mudam o estado da Assinatura; os demais são confirmados e ignorados.
const EVENTOS_DE_ASSINATURA = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

// Interface pública do módulo: `planos` pergunta se a Conta tem Assinatura vigente; as rotas abrem o
// checkout e o portal do assinante e recebem os webhooks.
export const criarAssinaturas = ({
  db,
  log,
  contas,
  email,
  stripe,
  config,
  agora = () => new Date(),
}: DependenciasAssinaturas) => {
  const disponivel = Boolean(stripe && config);

  const linhaDa = async (contaId: string) => {
    const [linha] = await db.select().from(assinatura).where(eq(assinatura.contaId, contaId));
    return linha;
  };

  const situacaoDe = async (contaId: string) => ({
    disponivel,
    ...situacaoDaAssinatura(await linhaDa(contaId), agora()),
  });

  // shortcut: lê todas as Assinaturas em memória; vira consulta paginada quando houver milhares.
  const idsComAssinaturaVigente = async () =>
    (await db.select().from(assinatura))
      .filter((l) => situacaoDaAssinatura(l, agora()).vigente)
      .map((l) => l.contaId);

  const doStripe = async <T>(chamada: (s: PortaStripe, c: ConfigAssinaturas) => Promise<T>) => {
    if (!stripe || !config) throw new AssinaturaIndisponivel();
    try {
      return await chamada(stripe, config);
    } catch (err) {
      log.error({ err }, "falha ao falar com o Stripe");
      throw new ErroDoStripe();
    }
  };

  const iniciarCheckout = async (contaId: string, emailDaConta: string) => {
    if (!disponivel) throw new AssinaturaIndisponivel();
    const linha = await linhaDa(contaId);
    if (situacaoDaAssinatura(linha, agora()).vigente) throw new ContaJaTemAssinatura();
    return doStripe((s, c) =>
      s.criarSessaoDeCheckout({
        contaId,
        email: emailDaConta,
        clienteId: linha?.clienteId,
        precoId: c.precoPro,
        urlSucesso: `${c.urlWeb}/conta/plano?checkout=sucesso`,
        urlCancelamento: `${c.urlWeb}/conta/plano?checkout=cancelado`,
      }),
    );
  };

  const abrirPortal = async (contaId: string) => {
    if (!disponivel) throw new AssinaturaIndisponivel();
    const linha = await linhaDa(contaId);
    if (!linha) throw new ContaSemAssinatura();
    return doStripe((s, c) =>
      s.criarSessaoDoPortal({ clienteId: linha.clienteId, urlRetorno: `${c.urlWeb}/conta/plano` }),
    );
  };

  const avisarFalhaDePagamento = async (contaId: string, falhouEm: Date) => {
    try {
      const para = (await contas.emailsDe([contaId])).get(contaId);
      if (!para || !config) return;
      await email.enviar({
        para,
        assunto: "O pagamento do seu Plano Pro falhou",
        texto: `Não conseguimos cobrar a Assinatura do Plano Pro. Atualize o cartão até ${dataCivil(fimDaTolerancia(falhouEm))} em ${config.urlWeb}/conta/plano.\n\nDepois desse prazo a Conta volta ao Plano Gratuito. Seus dados continuam visíveis; só criar Empresas atendidas, Classificações e Simulações novas fica bloqueado pelos limites do Gratuito.`,
      });
    } catch (err) {
      // O aviso na tela (C2) segue valendo; falha de e-mail não pode derrubar o webhook.
      log.warn({ err, contaId }, "não foi possível enviar o aviso de pagamento");
    }
  };

  // O estado da Assinatura só muda aqui. O corpo bruto é o que o Stripe assinou, então chega sem parse.
  const processarWebhook = async (corpo: string, cabecalhoDeAssinatura: string | undefined) => {
    if (!config) throw new AssinaturaIndisponivel();
    verificarAssinaturaDoWebhook(corpo, cabecalhoDeAssinatura, config.segredoDoWebhook, agora());
    let json: unknown;
    try {
      json = JSON.parse(corpo);
    } catch {
      throw new WebhookInvalido();
    }
    const evento = esquemaDoEvento.safeParse(json);
    if (!evento.success) throw new WebhookInvalido();
    const { id, type, created, data } = evento.data;
    if (!EVENTOS_DE_ASSINATURA.has(type)) return;

    const sub = lerAssinaturaDoEvento(data.object);
    const contaId =
      sub.contaId ??
      (
        await db
          .select({ contaId: assinatura.contaId })
          .from(assinatura)
          .where(eq(assinatura.clienteId, sub.clienteId))
      )[0]?.contaId;
    if (!contaId || !(await contas.buscarConta(contaId))) {
      log.warn({ evento: id, tipo: type }, "evento de Assinatura sem Conta correspondente");
      return;
    }

    const eventoEm = new Date(created * 1000);
    const falhaNova = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`assinaturas:${contaId}`}))`);
      const inserido = await tx
        .insert(eventoStripe)
        .values({ id, tipo: type })
        .onConflictDoNothing()
        .returning({ id: eventoStripe.id });
      if (inserido.length === 0) return false; // evento repetido: nada muda
      const [atual] = await tx.select().from(assinatura).where(eq(assinatura.contaId, contaId));
      if (atual && eventoEm < atual.eventoEm) return false; // chegou fora de ordem
      const mesma = atual?.assinaturaStripeId === sub.id;
      // Encerramento de uma Assinatura antiga não derruba a nova da mesma Conta.
      if (atual && !mesma && type === "customer.subscription.deleted") return false;
      const emFalha = sub.status === "past_due" || sub.status === "unpaid";
      const jaEmFalha = mesma && atual?.pagamentoFalhouEm != null;
      const pagamentoFalhouEm = emFalha ? (jaEmFalha ? atual.pagamentoFalhouEm : eventoEm) : null;
      const valores = {
        clienteId: sub.clienteId,
        assinaturaStripeId: sub.id,
        status: sub.status,
        cancelaNoFimDoPeriodo: sub.cancelaNoFimDoPeriodo,
        periodoFim: sub.periodoFim,
        pagamentoFalhouEm,
        eventoEm,
      };
      await tx
        .insert(assinatura)
        .values({ contaId, ...valores })
        .onConflictDoUpdate({ target: assinatura.contaId, set: valores });
      return emFalha && !jaEmFalha;
    });
    if (falhaNova) await avisarFalhaDePagamento(contaId, eventoEm);
  };

  // Antes da exclusão LGPD da Conta: cancela no Stripe para não seguir cobrando (issue #38). Sem linha local,
  // não há o que cancelar; falha na API do Stripe impede a exclusão.
  const cancelarParaExclusaoDaConta = async (contaId: string) => {
    const linha = await linhaDa(contaId);
    if (!linha) return;
    await doStripe((s) => s.cancelarAssinatura(linha.assinaturaStripeId));
  };

  return {
    disponivel,
    situacaoDe,
    idsComAssinaturaVigente,
    iniciarCheckout,
    abrirPortal,
    processarWebhook,
    cancelarParaExclusaoDaConta,
  };
};

export type Assinaturas = ReturnType<typeof criarAssinaturas>;
