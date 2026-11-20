import { ganchosLgpdImportacao } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { registrarImportacao } from "./rotas.ts";
import { criarImportacao, type ImportacaoDeItens } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    importacao: ImportacaoDeItens;
  }
}

export const moduloImportacao = definirModulo({
  nome: "importacao",
  criar: ({ db, servicos }) =>
    criarImportacao({
      db,
      catalogo: servicos.catalogo,
      empresasAtendidas: servicos.empresasAtendidas,
    }),
  rotas: (app) => registrarImportacao(app),
  ...ganchosLgpdImportacao,
});
