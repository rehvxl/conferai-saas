import { ganchosLgpdAvisos } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { TIPO_JOB_NOVA_VERSAO_AFETA_ITENS } from "./enfileirar.ts";
import { executarAvisosNovaVersao } from "./processar-nova-versao.ts";
import { registrarAvisos } from "./rotas.ts";
import { type Avisos, criarAvisos } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    avisos: Avisos;
  }
}

export const moduloAvisos = definirModulo({
  nome: "avisos",
  criar: ({ db, sql }) => criarAvisos({ db, conexao: sql }),
  rotas: (app) => registrarAvisos(app),
  worker: {
    jobs: {
      [TIPO_JOB_NOVA_VERSAO_AFETA_ITENS]: executarAvisosNovaVersao,
    },
  },
  ...ganchosLgpdAvisos,
});
