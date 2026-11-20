import { createTransport } from "nodemailer";
import type { Portas } from "../portas.ts";

// Em desenvolvimento o SMTP é o Mailpit do compose (smtp://localhost:1025).
export const criarEmailSmtp = (smtpUrl: string, remetente: string): Portas["email"] => {
  const transporte = createTransport(smtpUrl);
  return {
    enviar: async ({ para, assunto, texto }) => {
      await transporte.sendMail({ from: remetente, to: para, subject: assunto, text: texto });
    },
  };
};
