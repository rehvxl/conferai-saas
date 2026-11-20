import { z } from "zod";

export const ExportacaoContaSchema = z
  .object({
    id: z.string().uuid(),
    status: z.enum(["pendente", "pronto", "falhou"]),
    expiraEm: z.iso.datetime(),
    pronto: z.boolean().optional().meta({
      description: "Verdadeiro quando o ZIP já pode ser baixado (status pronto).",
    }),
  })
  .meta({ id: "ExportacaoConta" });

export const IdExportacaoContaSchema = z
  .object({ exportacaoId: z.string().uuid() })
  .meta({ id: "IdExportacaoConta" });

const Senha = z.string().min(8).max(128);

export const ExclusaoContaSchema = z
  .object({
    confirmacao: z.literal("excluir minha conta").meta({
      description: "Digite exatamente esta frase para confirmar a exclusão irreversível.",
    }),
    senha: Senha.optional().meta({
      description:
        "Obrigatória quando a Conta entra com senha; omita após reautenticação recente só com Google.",
    }),
  })
  .meta({ id: "ExclusaoConta" });

export type ExportacaoConta = z.infer<typeof ExportacaoContaSchema>;
export type ExclusaoConta = z.infer<typeof ExclusaoContaSchema>;
