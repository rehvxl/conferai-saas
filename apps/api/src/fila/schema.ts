import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const esquemaJobs = pgSchema("jobs");

export const filaJob = esquemaJobs.table(
  "fila_job",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tipo: text("tipo").notNull(),
    payload: jsonb("payload").notNull().default({}),
    status: text("status").notNull().default("pendente"),
    tentativas: integer("tentativas").notNull().default(0),
    maxTentativas: integer("max_tentativas").notNull().default(5),
    agendadoPara: timestamp("agendado_para", { withTimezone: true }).notNull().defaultNow(),
    reservadoEm: timestamp("reservado_em", { withTimezone: true }),
    reservadoPor: text("reservado_por"),
    concluidoEm: timestamp("concluido_em", { withTimezone: true }),
    ultimoErro: text("ultimo_erro"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("fila_job_reserva_idx").on(t.status, t.agendadoPara).where(sql`${t.status} = 'pendente'`),
    index("fila_job_tipo_status_idx").on(t.tipo, t.status),
  ],
);
