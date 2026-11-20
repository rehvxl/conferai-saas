import { z } from "zod";

const Email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254))
  .meta({ example: "ana@escritorio.com.br" });

const Senha = z.string().min(8).max(128).meta({ description: "De 8 a 128 caracteres." });

const Token = z.string().min(1).max(512);

export const CadastroSchema = z
  .object({
    nome: z.string().trim().min(1).max(120),
    email: Email,
    senha: Senha,
    aceiteTermos: z.literal(true).meta({
      description: "Aceite explícito dos termos de uso e da política de privacidade.",
    }),
  })
  .meta({ id: "Cadastro" });

export const EntrarSchema = z
  .object({ email: Email, senha: z.string().min(1).max(128) })
  .meta({ id: "Entrar" });

export const EmailSchema = z.object({ email: Email }).meta({ id: "EmailDaConta" });

export const ConfirmarEmailSchema = z.object({ token: Token }).meta({ id: "ConfirmarEmail" });

export const RedefinirSenhaSchema = z
  .object({ token: Token, novaSenha: Senha })
  .meta({ id: "RedefinirSenha" });

export const AceitarTermosSchema = z
  .object({
    aceiteTermos: z.literal(true).meta({
      description: "Aceite explícito dos termos de uso e da política de privacidade vigentes.",
    }),
  })
  .meta({ id: "AceitarTermos" });

export const ContaSchema = z
  .object({
    id: z.string(),
    nome: z.string(),
    email: z.string(),
    emailConfirmado: z.boolean(),
    termosAceitosEm: z.iso.datetime().nullable(),
    administrador: z
      .boolean()
      .meta({ description: "Dono do produto (lista de e-mails da configuração)." }),
    termosUsoVersaoAceita: z.string().nullable(),
    politicaPrivacidadeVersaoAceita: z.string().nullable(),
    termosPendentes: z.boolean().meta({
      description: "Verdadeiro quando a Conta precisa aceitar de novo a versão vigente dos termos.",
    }),
  })
  .meta({ id: "Conta" });

export type AceitarTermos = z.infer<typeof AceitarTermosSchema>;
export type Cadastro = z.infer<typeof CadastroSchema>;
export type Conta = z.infer<typeof ContaSchema>;
