import { ErroDoMotor } from "../erros.ts";
import { CODIGOS_VSN, type CodigoVsn } from "./codigosVsn.ts";

/** Erro RFC 7807 do JAR (`ErroDetalhe`) sem o `type`, que é a URL da API que hospeda a consulta do catálogo. */
export interface ErroDetalhe {
  code: string;
  title: string;
  pointer: string;
  detail: string;
}

export function erroDetalhe(codigo: CodigoVsn, pointer: string, detail: string): ErroDetalhe {
  const { code, title } = CODIGOS_VSN[codigo];
  return { code, title, pointer, detail };
}

/** A operação inteira é recusada (HTTP 422 do JAR), com todos os erros globais encontrados. */
export class OperacaoSimplesRecusada extends ErroDoMotor {
  readonly status = 422;
  constructor(readonly erros: ErroDetalhe[]) {
    super("OPERACAO_SIMPLES_RECUSADA", `O cálculo contém ${erros.length} erro(s).`);
    this.name = "OperacaoSimplesRecusada";
  }
}
