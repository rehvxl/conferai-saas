import { ErroDeDominio } from "../erros.ts";

export class ConfirmacaoInvalida extends ErroDeDominio {
  readonly codigo = "confirmacao_invalida";
  readonly status = 400;
  readonly titulo = "Confirmação inválida";
}

export class CredencialNecessaria extends ErroDeDominio {
  readonly codigo = "credencial_necessaria";
  readonly status = 400;
  readonly titulo = "Senha ou reautenticação recente necessária";
}

export class ExportacaoNaoEncontrada extends ErroDeDominio {
  readonly codigo = "exportacao_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Exportação não encontrada";
}

export class ExportacaoNaoPronta extends ErroDeDominio {
  readonly codigo = "exportacao_nao_pronta";
  readonly status = 409;
  readonly titulo = "Exportação ainda não está pronta";
}

export class FalhaAoCancelarAssinatura extends ErroDeDominio {
  readonly codigo = "falha_ao_cancelar_assinatura";
  readonly status = 502;
  readonly titulo = "Não foi possível cancelar a Assinatura no Stripe";
}
