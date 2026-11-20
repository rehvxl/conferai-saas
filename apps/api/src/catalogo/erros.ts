import { ErroDeDominio } from "../erros.ts";

export class ItemNaoEncontrado extends ErroDeDominio {
  readonly codigo = "item_nao_encontrado";
  readonly status = 404;
  readonly titulo = "Item não encontrado";
}
