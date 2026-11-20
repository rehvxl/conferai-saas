import { z } from "zod";
import { definirModulo } from "../modulo.ts";
import { criarEmailSmtp } from "./smtp.ts";

export const moduloEmail = definirModulo({
  nome: "email",
  ambiente: z.object({
    // Em desenvolvimento, o Mailpit do compose (interface em http://localhost:8025).
    SMTP_URL: z.string().min(1).default("smtp://localhost:1025"),
    EMAIL_REMETENTE: z.string().min(1).default("Conferai <nao-responder@conferai.com.br>"),
  }),
  portas: (env) => ({ email: criarEmailSmtp(env.SMTP_URL, env.EMAIL_REMETENTE) }),
  // O worker ainda não envia e-mail.
  worker: { portas: () => ({ email: { enviar: async () => {} } }) },
});
