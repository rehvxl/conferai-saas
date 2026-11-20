import { definirModulo } from "../modulo.ts";
import { registrarClassificacao } from "./rotas.ts";
import { type Classificacoes, criarClassificacao } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    classificacao: Classificacoes;
  }
}

export const moduloClassificacao = definirModulo({
  nome: "classificacao",
  criar: ({ db, servicos, agora }) =>
    criarClassificacao({
      db,
      catalogo: servicos.catalogo,
      tabelas: servicos.tabelas,
      planos: servicos.planos,
      empresasAtendidas: servicos.empresasAtendidas,
      contas: servicos.contas,
      sugestaoIa: () => servicos.sugestaoIa,
      agora,
    }),
  rotas: (app) => registrarClassificacao(app),
});
