import { ErroDeDominio } from "../erros.ts";

export class ClassificacaoNaoEncontrada extends ErroDeDominio {
  readonly codigo = "classificacao_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Este Item ainda não tem Classificação";
}

export class ItemJaClassificado extends ErroDeDominio {
  readonly codigo = "item_ja_classificado";
  readonly status = 409;
  readonly titulo = "Este Item já tem Classificação";
}

export class ItemSemCodigo extends ErroDeDominio {
  readonly codigo = "item_sem_codigo";
  readonly status = 409;
  readonly titulo = "Informe o NCM ou NBS do Item para classificá-lo";
}

export class SemRespostaUnicaDaTabela extends ErroDeDominio {
  readonly codigo = "sem_resposta_unica_da_tabela";
  readonly status = 409;
  readonly titulo =
    "A tabela da Versão vigente não tem uma resposta única para este código. Peça a sugestão por IA na tela do Item.";
}

export class TransicaoInvalida extends ErroDeDominio {
  readonly codigo = "transicao_invalida_da_classificacao";
  readonly status = 409;
  constructor(readonly titulo: string) {
    super(titulo);
  }
}

export class CClassTribInexistente extends ErroDeDominio {
  readonly codigo = "c_class_trib_inexistente";
  readonly status = 422;
  readonly titulo = "Este cClassTrib não existe na Versão das tabelas vigente. Confira na tabela.";
}

export class ItemComClassificacao extends ErroDeDominio {
  readonly codigo = "item_com_classificacao";
  readonly status = 409;
  readonly titulo =
    "Este Item tem Classificação com histórico de decisões, e o histórico não se apaga. Reabra ou corrija a Classificação se ela estiver errada.";
}

export class TarefaClassificarTodosNaoEncontrada extends ErroDeDominio {
  readonly codigo = "tarefa_classificar_todos_nao_encontrada";
  readonly status = 404;
  readonly titulo = "A tarefa de classificar todos não existe ou é de outra Conta";
}

export class ClassificacaoConfirmadaBloqueiaCodigo extends ErroDeDominio {
  readonly codigo = "classificacao_confirmada_bloqueia_codigo";
  readonly status = 409;
  readonly titulo =
    "A Classificação deste Item está confirmada. Reabra a Classificação antes de mudar o NCM ou NBS.";
}
