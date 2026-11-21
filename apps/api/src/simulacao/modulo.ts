import { ganchosLgpdSimulacao } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { registrarSimulacao } from "./rotas.ts";
import { criarSimulacao, type Simulacoes } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    simulacao: Simulacoes;
  }
}

export const moduloSimulacao = definirModulo({
  nome: "simulacao",
  criar: ({ db, servicos, agora }) =>
    criarSimulacao({
      db,
      catalogo: servicos.catalogo,
      classificacao: servicos.classificacao,
      empresasAtendidas: servicos.empresasAtendidas,
      tabelas: servicos.tabelas,
      planos: servicos.planos,
      agora,
    }),
  rotas: (app, { servicos }) => registrarSimulacao(app, servicos.simulacao),
  ...ganchosLgpdSimulacao,
});
