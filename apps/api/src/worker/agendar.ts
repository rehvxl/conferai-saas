import type postgres from "postgres";
import { enfileirar, haJobPendente } from "../fila/fila.ts";

const TIPO_SINCRONIZACAO = "sincronizar_tabelas";

export const enfileirarSincronizacaoDiariaSeNecessario = async (sql: postgres.Sql) => {
  if (await haJobPendente(sql, TIPO_SINCRONIZACAO)) return;
  await enfileirar(sql, { tipo: TIPO_SINCRONIZACAO, payload: { origem: "cron_diario" } });
};

export const iniciarAgendamentoDiario = (horaUtc: number, aoDisparar: () => Promise<void>) => {
  let ultimoDia = "";

  const verificar = async () => {
    const agora = new Date();
    const dia = agora.toISOString().slice(0, 10);
    if (agora.getUTCHours() !== horaUtc || ultimoDia === dia) return;
    ultimoDia = dia;
    await aoDisparar();
  };

  const timer = setInterval(() => {
    verificar().catch(() => undefined);
  }, 60_000);

  return () => clearInterval(timer);
};
