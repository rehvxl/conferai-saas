import { z } from "zod";
import { definirModulo } from "../modulo.ts";
import {
  enfileirarSincronizacaoDiariaSeNecessario,
  iniciarAgendamentoDiario,
} from "../worker/agendar.ts";
import type { PortaReceita } from "./porta-receita.ts";
import { criarPortaReceitaHttp } from "./porta-receita.ts";
import { registrarRotasTabelas } from "./rotas.ts";
import { criarTabelas, type Tabelas } from "./servico.ts";
import { executarSincronizacaoComPortas } from "./sincronizar.ts";

declare module "../modulo.ts" {
  interface ServicosDosModulos {
    tabelas: Tabelas;
  }
}

declare module "../portas.ts" {
  interface Portas {
    receita?: PortaReceita;
  }
}

export const moduloTabelas = definirModulo({
  nome: "tabelas",
  criar: ({ sql }) => criarTabelas({ sql }),
  rotas: (app, { sql }) => registrarRotasTabelas(app, sql),
  worker: {
    ambiente: z.object({
      RECEITA_BASE_URL: z
        .string()
        .url()
        .default("https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo"),
      SINCRONIZACAO_CRON_UTC_HORA: z.coerce.number().int().min(0).max(23).default(9),
    }),
    portas: (env) => ({ receita: criarPortaReceitaHttp(env.RECEITA_BASE_URL) }),
    jobs: {
      sincronizar_tabelas: async ({ sql, log, portas }) => {
        await executarSincronizacaoComPortas(sql, log, portas);
      },
    },
    agendar: ({ sql, log, env }) =>
      iniciarAgendamentoDiario(env.SINCRONIZACAO_CRON_UTC_HORA, async () => {
        await enfileirarSincronizacaoDiariaSeNecessario(sql);
        log.info("sincronização diária das tabelas enfileirada");
      }),
  },
});
