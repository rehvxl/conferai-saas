import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().default(3001),
});

// Falha na subida com configuração inválida (CODING_STANDARDS.md, "Configuração e segredos").
export const carregarConfig = (env: NodeJS.ProcessEnv) => esquema.parse(env);
