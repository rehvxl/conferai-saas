import { ErroDeDominio } from "../erros.ts";

export class ImportacaoNaoEncontrada extends ErroDeDominio {
  readonly codigo = "importacao_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Importação não encontrada";
}

export class ArquivoGrandeDemais extends ErroDeDominio {
  readonly codigo = "arquivo_grande_demais";
  readonly status = 413;
  readonly titulo =
    "O arquivo passa de 2 MB. Envie só as colunas necessárias ou divida a planilha.";
}

export class FormatoNaoSuportado extends ErroDeDominio {
  readonly codigo = "formato_nao_suportado";
  readonly status = 415;
  readonly titulo =
    "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo.";
}

export class PlanilhaIlegivel extends ErroDeDominio {
  readonly codigo = "planilha_ilegivel";
  readonly status = 422;
  readonly titulo =
    "Não foi possível ler a planilha. Confira se o arquivo abre no Excel e envie de novo.";
}

export class PlanilhaVazia extends ErroDeDominio {
  readonly codigo = "planilha_vazia";
  readonly status = 422;
  readonly titulo = "A planilha não tem linhas de dados abaixo do cabeçalho.";
}

export class PlanilhaGrandeDemais extends ErroDeDominio {
  readonly codigo = "planilha_grande_demais";
  readonly status = 422;
  readonly titulo = "A planilha passa de 5.000 linhas. Divida o arquivo e importe em partes.";
}
