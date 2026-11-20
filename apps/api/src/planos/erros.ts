import type { PlanoId } from "@conferai/contratos";
import { ErroDeDominio } from "../erros.ts";

export class LimiteDoPlanoAtingido extends ErroDeDominio {
  readonly codigo = "limite_do_plano_atingido";
  // 402: o caminho para seguir é mudar de Plano (C2), não tentar de novo nem pedir permissão.
  readonly status = 402;
  readonly titulo = "Limite do Plano atingido";
  readonly extensoes: Record<string, string | number>;
  constructor(recurso: string, plano: PlanoId, limite: number, usadas: number) {
    super(`limite de ${recurso} do Plano ${plano} atingido`);
    this.extensoes = { recurso, plano, limite, usadas };
  }
}

export class ContaNaoEncontrada extends ErroDeDominio {
  readonly codigo = "conta_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Conta não encontrada";
}

export class ContaJaTemPlanoConcedido extends ErroDeDominio {
  readonly codigo = "conta_ja_tem_plano_concedido";
  readonly status = 409;
  readonly titulo = "Esta Conta já é uma Conta de teste. Revogue antes de conceder de novo.";
}

export class ContaSemPlanoConcedido extends ErroDeDominio {
  readonly codigo = "conta_sem_plano_concedido";
  readonly status = 409;
  readonly titulo = "Esta Conta não é uma Conta de teste.";
}

export class FimDaConcessaoNoPassado extends ErroDeDominio {
  readonly codigo = "fim_da_concessao_no_passado";
  readonly status = 400;
  readonly titulo = "A data de fim da concessão não pode ser anterior a hoje";
}
