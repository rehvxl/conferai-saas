import { z } from "zod";

// Variável de ambiente opcional: vazia (`NOME=` no .env) vale como ausente.
export const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), s.optional());
