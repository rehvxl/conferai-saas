import type { Problema } from "@conferai/contratos";
import { ErroDeDominio } from "../erros.ts";

export class SimulacaoNaoEncontrada extends ErroDeDominio {
  readonly codigo = "simulacao_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Simulação não encontrada";
}

export class ItemSemClassificacao extends ErroDeDominio {
  readonly codigo = "item_sem_classificacao";
  readonly status = 409;
  readonly titulo = "Item sem Classificação";
}

export class TabelasDoMotorIndisponiveis extends ErroDeDominio {
  readonly codigo = "tabelas_do_motor_indisponiveis";
  readonly status = 409;
  readonly titulo = "Esta Versão das tabelas não tem o retrato do motor";
}

// O motor recusou um Item (400, 404 ou 422): `erros` traz código, título, caminho e detalhe.
export class ItemDaSimulacaoRecusado extends ErroDeDominio {
  constructor(
    readonly status: 400 | 404 | 422,
    readonly codigo: string,
    readonly titulo: string,
    readonly erros: NonNullable<Problema["erros"]>,
  ) {
    super(titulo);
  }
}
