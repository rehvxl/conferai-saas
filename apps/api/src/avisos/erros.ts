import { ErroDeDominio } from "../erros.ts";

export class AvisoNaoEncontrado extends ErroDeDominio {
  readonly codigo = "aviso_nao_encontrado";
  readonly status = 404;
  readonly titulo = "Aviso não encontrado";
}
