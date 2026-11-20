import { definirModulo } from "../modulo.ts";
import { executarExportacaoLgpd, TIPO_JOB_EXPORTACAO_LGPD } from "./job-exportacao.ts";
import { registrarLgpd } from "./rotas.ts";
import { criarLgpd, type Lgpd } from "./servico.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    lgpd: Lgpd;
  }
}

export const moduloLgpd = definirModulo({
  nome: "lgpd",
  criar: (contexto) =>
    criarLgpd({
      db: contexto.db,
      sql: contexto.sql,
      log: contexto.log,
      contas: contexto.servicos.contas,
      assinaturas: contexto.servicos.assinaturas,
      email: contexto.portas.email,
      agora: contexto.agora,
    }),
  rotas: (app, { servicos }) => registrarLgpd(app, servicos.lgpd),
  worker: {
    jobs: {
      [TIPO_JOB_EXPORTACAO_LGPD]: executarExportacaoLgpd,
    },
  },
});
