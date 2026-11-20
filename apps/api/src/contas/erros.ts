import { APIError } from "better-auth/api";
import { ErroDeDominio } from "../erros.ts";

export class NaoAutenticado extends ErroDeDominio {
  readonly codigo = "nao_autenticado";
  readonly status = 401;
  readonly titulo = "Autenticação necessária";
}

export class CredenciaisInvalidas extends ErroDeDominio {
  readonly codigo = "credenciais_invalidas";
  readonly status = 401;
  readonly titulo = "E-mail ou senha incorretos";
}

export class EmailNaoConfirmado extends ErroDeDominio {
  readonly codigo = "email_nao_confirmado";
  readonly status = 403;
  readonly titulo = "Confirme seu e-mail para entrar";
}

export class TokenInvalido extends ErroDeDominio {
  readonly codigo = "token_invalido";
  readonly status = 400;
  readonly titulo = "Link inválido ou expirado";
}

export class TermosNaoAceitos extends ErroDeDominio {
  readonly codigo = "termos_nao_aceitos";
  readonly status = 403;
  readonly titulo = "Aceite os termos de uso para continuar";
}

export class ProvedorIndisponivel extends ErroDeDominio {
  readonly codigo = "provedor_indisponivel";
  readonly status = 404;
  readonly titulo = "Esta forma de entrar não está disponível";
}

export class OrigemNaoConfiavel extends ErroDeDominio {
  readonly codigo = "origem_nao_confiavel";
  readonly status = 403;
  readonly titulo = "Origem da requisição não confiável";
}

export class LimiteDeTentativas extends ErroDeDominio {
  readonly codigo = "limite_de_tentativas";
  readonly status = 429;
  readonly titulo = "Muitas tentativas; tente de novo em instantes";
  readonly retryAfterSegundos: number;
  constructor(retryAfterSegundos: number) {
    super("limite de tentativas");
    this.retryAfterSegundos = retryAfterSegundos;
  }
}

// Traduz o erro do Better Auth para exceção de domínio; o que não conhecemos segue como erro inesperado (500).
export const traduzirErroDoAuth = (erro: unknown): never => {
  if (erro instanceof APIError) {
    const codigo = (erro.body as { code?: string } | undefined)?.code;
    switch (codigo) {
      case "INVALID_EMAIL_OR_PASSWORD":
        throw new CredenciaisInvalidas();
      case "EMAIL_NOT_VERIFIED":
        throw new EmailNaoConfirmado();
      case "INVALID_TOKEN":
      case "TOKEN_EXPIRED":
        throw new TokenInvalido();
    }
  }
  throw erro;
};
