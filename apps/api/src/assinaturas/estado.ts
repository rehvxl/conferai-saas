import type { AssinaturaDaConta } from "@conferai/contratos";
import { dataCivil } from "../periodo.ts";
import type { assinatura } from "./schema.ts";

type Linha = typeof assinatura.$inferSelect;

// Depois da primeira falha de pagamento o Pro segue por este prazo; passado ele, a Conta volta ao Gratuito.
export const DIAS_DE_TOLERANCIA = 7;
const DIA_MS = 86_400_000;

export const fimDaTolerancia = (falhouEm: Date) =>
  new Date(falhouEm.getTime() + DIAS_DE_TOLERANCIA * DIA_MS);

// Estado da Assinatura num instante, a partir só do que os webhooks gravaram. `vigente` é o que dá Pro.
export const situacaoDaAssinatura = (
  linha: Linha | null | undefined,
  agora: Date,
): Omit<AssinaturaDaConta, "disponivel"> & { vigente: boolean } => {
  const nenhuma = {
    vigente: false,
    estado: "nenhuma" as const,
    proximaCobranca: null,
    vigenteAte: null,
    prazoDoPagamento: null,
  };
  if (!linha) return nenhuma;
  const fim = linha.periodoFim ? dataCivil(linha.periodoFim) : null;
  if (linha.status === "active" || linha.status === "trialing") {
    if (!linha.cancelaNoFimDoPeriodo)
      return { ...nenhuma, vigente: true, estado: "ativa", proximaCobranca: fim };
    // Cancelada: o Pro é do período já pago, mesmo que o evento de encerramento atrase.
    const noPeriodo = !linha.periodoFim || agora < linha.periodoFim;
    return noPeriodo
      ? { ...nenhuma, vigente: true, estado: "cancelada", vigenteAte: fim }
      : nenhuma;
  }
  if (linha.status === "past_due" || linha.status === "unpaid") {
    if (!linha.pagamentoFalhouEm) return nenhuma;
    const limite = fimDaTolerancia(linha.pagamentoFalhouEm);
    return agora < limite
      ? {
          ...nenhuma,
          vigente: true,
          estado: "pagamento_pendente",
          prazoDoPagamento: dataCivil(limite),
        }
      : nenhuma;
  }
  return nenhuma;
};
