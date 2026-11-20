import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ErroDeDominio } from "../erros.ts";

export class VersaoTabelasNaoEncontrada extends ErroDeDominio {
  readonly codigo = "versao_tabelas_nao_encontrada";
  readonly status = 404 as ContentfulStatusCode;
  readonly titulo = "Versão das tabelas não encontrada";
}

export class CodigoTabelaNaoEncontrado extends ErroDeDominio {
  readonly codigo = "codigo_tabela_nao_encontrado";
  readonly status = 404 as ContentfulStatusCode;
  readonly titulo = "Código não encontrado nesta Versão das tabelas";
}

export class VersaoTabelasInexistenteParaData extends ErroDeDominio {
  readonly codigo = "versao_tabelas_inexistente_para_data";
  readonly status = 404 as ContentfulStatusCode;
  readonly titulo = "Não há Versão das tabelas para esta data";
}
