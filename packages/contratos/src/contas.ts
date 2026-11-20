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

// Formas de entrar ligadas à Conta.
export const EntradaSchema = z.enum(["senha", "google"]).meta({ id: "Entrada" });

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
    entradas: z.array(EntradaSchema),
  })
  .meta({ id: "Conta" });

// Só rota interna da web volta depois do login (nunca URL externa).
const RotaInterna = z
  .string()
  .max(2000)
  .regex(/^\/(?!\/)/);

export const EntrarComGoogleSchema = z
  .object({ proximo: RotaInterna.optional() })
  .meta({ id: "EntrarComGoogle" });

export const ProvedoresSchema = z
  .object({
    google: z.boolean(),
    simulado: z.boolean().meta({
      description: "Google e Stripe simulados (`PROVEDORES_SIMULADOS`, só em desenvolvimento).",
    }),
  })
  .meta({ id: "Provedores" });

export type AceitarTermos = z.infer<typeof AceitarTermosSchema>;
export type Cadastro = z.infer<typeof CadastroSchema>;
export type Conta = z.infer<typeof ContaSchema>;
export type Provedores = z.infer<typeof ProvedoresSchema>;
