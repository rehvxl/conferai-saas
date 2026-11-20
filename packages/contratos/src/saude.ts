import { z } from "zod";

export const SaudeSchema = z
  .object({
    status: z.enum(["ok", "erro"]),
    banco: z.enum(["ok", "indisponivel"]),
  })
  .meta({ id: "Saude" });

export type Saude = z.infer<typeof SaudeSchema>;
