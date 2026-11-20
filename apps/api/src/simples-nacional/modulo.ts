import { definirModulo } from "../modulo.ts";
import { registrarSimplesNacional } from "./rotas.ts";
import { criarSimplesNacional, type SimplesNacional } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    simplesNacional: SimplesNacional;
  }
}

export const moduloSimplesNacional = definirModulo({
  nome: "simplesNacional",
  criar: ({ servicos, agora }) => criarSimplesNacional({ tabelas: servicos.tabelas, agora }),
  rotas: (app, { servicos }) => registrarSimplesNacional(app, servicos.simplesNacional),
});
