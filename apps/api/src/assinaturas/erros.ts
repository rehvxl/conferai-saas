import { ErroDeDominio } from "../erros.ts";

export class AssinaturaIndisponivel extends ErroDeDominio {
  readonly codigo = "assinatura_indisponivel";
  readonly status = 503;
  readonly titulo = "A Assinatura do Pro ainda não está disponível";
}

export class ContaJaTemAssinatura extends ErroDeDominio {
  readonly codigo = "conta_ja_tem_assinatura";
  readonly status = 409;
  readonly titulo = "Esta Conta já tem uma Assinatura. Use Gerenciar Assinatura.";
}

export class ContaSemAssinatura extends ErroDeDominio {
  readonly codigo = "conta_sem_assinatura";
  readonly status = 409;
  readonly titulo = "Esta Conta não tem Assinatura para gerenciar";
}

export class WebhookInvalido extends ErroDeDominio {
  readonly codigo = "webhook_invalido";
  readonly status = 400;
  readonly titulo = "Evento do Stripe recusado";
}

export class ErroDoStripe extends ErroDeDominio {
  readonly codigo = "stripe_indisponivel";
  readonly status = 502;
  readonly titulo = "Não foi possível falar com o Stripe agora";
}

export class SessaoSimuladaNaoEncontrada extends ErroDeDominio {
  readonly codigo = "sessao_simulada_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Esta página do Stripe simulado não existe mais";
}
