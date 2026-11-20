import type { MensagemDeEmail } from "../portas.ts";

export const emailDeConfirmacao = (para: string, nome: string, link: string): MensagemDeEmail => ({
  para,
  assunto: "Confirme seu e-mail no Conferai",
  texto: `Olá, ${nome}.\n\nConfirme seu e-mail para ativar sua Conta no Conferai:\n${link}\n\nO link vale por 24 horas. Se você não criou uma Conta, ignore esta mensagem.`,
});

export const emailDeRedefinicao = (para: string, nome: string, link: string): MensagemDeEmail => ({
  para,
  assunto: "Redefinição de senha do Conferai",
  texto: `Olá, ${nome}.\n\nRecebemos um pedido para redefinir a senha da sua Conta:\n${link}\n\nO link vale por 1 hora. Se não foi você, ignore esta mensagem: sua senha continua a mesma.`,
});
