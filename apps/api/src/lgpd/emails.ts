import type { MensagemDeEmail } from "../portas.ts";

export const emailDeExclusaoConfirmada = (para: string): MensagemDeEmail => ({
  para,
  assunto: "Sua Conta no Conferai foi excluída",
  texto:
    "Recebemos e concluímos o pedido de exclusão da sua Conta no Conferai.\n\nTodos os seus dados foram apagados dos nossos sistemas, conforme a LGPD.\n\nSe não foi você, responda a este e-mail imediatamente.",
});
