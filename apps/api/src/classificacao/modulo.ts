import { ganchosLgpdClassificacao } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { executarClassificarTodos, TIPO_JOB_CLASSIFICAR_TODOS } from "./classificar-todos.ts";
import { registrarClassificacao } from "./rotas.ts";
import { type Classificacoes, criarClassificacao } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    classificacao: Classificacoes;
  }
}

export const moduloClassificacao = definirModulo({
  nome: "classificacao",
  criar: ({ db, sql, servicos, agora }) =>
    criarClassificacao({
      db,
      conexao: sql,
      catalogo: servicos.catalogo,
      idsSemClassificacao: servicos.catalogo.idsSemClassificacao.bind(servicos.catalogo),
      tabelas: servicos.tabelas,
      planos: servicos.planos,
      empresasAtendidas: servicos.empresasAtendidas,
      contas: servicos.contas,
      sugestaoIa: () => servicos.sugestaoIa,
      agora,
    }),
  rotas: (app) => registrarClassificacao(app),
  worker: {
    jobs: {
      [TIPO_JOB_CLASSIFICAR_TODOS]: executarClassificarTodos,
    },
  },
  ...ganchosLgpdClassificacao,
});
