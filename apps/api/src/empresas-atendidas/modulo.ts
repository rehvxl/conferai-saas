import { z } from "zod";
import { ganchosLgpdEmpresasAtendidas } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { criarFonteCnpjBrasilApi, type PortaCnpj } from "./porta-cnpj.ts";
import { registrarEmpresasAtendidas } from "./rotas.ts";
import { criarEmpresasAtendidas, type EmpresasAtendidas } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    empresasAtendidas: EmpresasAtendidas;
  }
  // A API exige a fonte de CNPJ; o worker (que não atende rotas) não a usa.
  interface PortasObrigatorias {
    cnpj: PortaCnpj;
  }
}
declare module "../portas.ts" {
  interface Portas {
    cnpj?: PortaCnpj;
  }
}

export const moduloEmpresasAtendidas = definirModulo({
  nome: "empresasAtendidas",
  ambiente: z.object({
    // Fonte pública de dados cadastrais do CNPJ (BrasilAPI, gratuita e sem chave).
    FONTE_CNPJ_URL: z.url().default("https://brasilapi.com.br"),
  }),
  portas: (env, { log }) => ({ cnpj: criarFonteCnpjBrasilApi({ url: env.FONTE_CNPJ_URL, log }) }),
  criar: ({ db, portas, servicos }) =>
    criarEmpresasAtendidas({ db, planos: servicos.planos, cnpj: portas.cnpj }),
  rotas: (app) => registrarEmpresasAtendidas(app),
  ...ganchosLgpdEmpresasAtendidas,
});
