/** Erro esperado do motor, com código estável para a API converter em resposta. */
export class ErroDoMotor extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ErroDoMotor";
  }
}

/** O caso usa uma regra que ainda não foi portada (tickets #5–#8 do motor). */
export class CalculoForaDoEscopo extends ErroDoMotor {
  constructor(motivo: string) {
    super("CALCULO_FORA_DO_ESCOPO", `Cálculo ainda não portado: ${motivo}`);
  }
}

/** A consulta às tabelas não encontrou o registro vigente que o cálculo exige. */
export class RegistroNaoEncontrado extends ErroDoMotor {
  constructor(detalhe: string) {
    super("REGISTRO_NAO_ENCONTRADO", `Tabela sem registro vigente: ${detalhe}`);
  }
}

export class ExpressaoInvalida extends ErroDoMotor {
  constructor(detalhe: string) {
    super("EXPRESSAO_INVALIDA", `Expressão inválida: ${detalhe}`);
  }
}

/**
 * Recusa de entrada, com a mesma mensagem e o mesmo HTTP do JAR (4xx).
 * O código é estável para a API; a mensagem é a do JAR, para a bateria conferir o motivo.
 */
export class EntradaRecusada extends ErroDoMotor {
  constructor(
    code: string,
    message: string,
    readonly status: 400 | 404 | 422,
  ) {
    super(code, message);
    this.name = "EntradaRecusada";
  }
}
