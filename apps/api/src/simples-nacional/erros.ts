import type { Problema } from "@conferai/contratos";
import { ErroDeDominio } from "../erros.ts";

export class AtividadeSimplesNaoEncontrada extends ErroDeDominio {
  readonly codigo = "atividade_simples_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Atividade do Simples Nacional não encontrada nesta data";
}

export class ClassificacaoSimplesNaoEncontrada extends ErroDeDominio {
  readonly codigo = "classificacao_simples_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Classificação não encontrada ou fora de vigência nesta data";
}

// A Versão existe, mas foi carregada antes das tabelas do Simples Nacional entrarem nela.
export class TabelasDoSimplesIndisponiveis extends ErroDeDominio {
  readonly codigo = "tabelas_do_simples_indisponiveis";
  readonly status = 409;
  readonly titulo = "Esta Versão das tabelas não tem as tabelas do Simples Nacional";
}

// Consulta recusada pelo motor com a mensagem da Receita (ex.: anexo ou tpDoc inválido).
export class ConsultaSimplesRecusada extends ErroDeDominio {
  readonly status = 400;
  constructor(
    readonly codigo: string,
    readonly titulo: string,
  ) {
    super(titulo);
  }
}

// A Simulação inteira é recusada (422): `erros` traz um item por regra violada, com o código VSN da Receita.
export class SimulacaoSimplesRecusada extends ErroDeDominio {
  readonly codigo = "simulacao_simples_recusada";
  readonly status = 422;
  readonly titulo = "Simulação do Simples Nacional recusada";
  constructor(readonly erros: NonNullable<Problema["erros"]>) {
    super(`${erros.length} erro(s) na Simulação`);
  }
}
