import { pino } from "pino";

// Só ids e metadados técnicos entram no log: nunca dado pessoal ou fiscal (CODING_STANDARDS.md, "Observabilidade").
export const criarLogger = (level: string, destino?: pino.DestinationStream, servico = "api") =>
  pino({ level, base: { servico } }, destino);

export type Logger = pino.Logger;
