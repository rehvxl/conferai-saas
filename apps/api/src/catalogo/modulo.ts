import { ganchosLgpdCatalogo } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { registrarCatalogo } from "./rotas.ts";
import { type Catalogo, criarCatalogo } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    catalogo: Catalogo;
  }
}

export const moduloCatalogo = definirModulo({
  nome: "catalogo",
  criar: ({ db, servicos }) =>
    criarCatalogo({
      db,
      empresasAtendidas: servicos.empresasAtendidas,
      classificacao: () => servicos.classificacao,
    }),
  rotas: (app) => registrarCatalogo(app),
  ...ganchosLgpdCatalogo,
});
