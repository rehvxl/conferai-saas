import type { PlanoId } from "@conferai/contratos";
import { ErroDeDominio } from "../erros.ts";

export class OrcamentoDeIaAtingido extends ErroDeDominio {
  readonly codigo = "orcamento_de_ia_atingido";
  readonly status = 402;
  readonly titulo = "Orçamento de IA do Plano atingido";
  readonly extensoes: Record<string, string | number>;
  constructor(plano: PlanoId, limiteUsd: number, usadoUsd: number) {
    super("orçamento mensal de IA atingido");
    this.extensoes = { plano, limiteUsd, usadoUsd };
  }
}
