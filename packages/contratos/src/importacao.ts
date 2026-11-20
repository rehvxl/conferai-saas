import { z } from "zod";
import { TipoDoItemSchema } from "./catalogo.ts";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

// Limites da importação de Itens (#29). A leitura é síncrona, dentro da requisição: acima disso a planilha
// é recusada inteira (nada é truncado em silêncio) e o contador divide o arquivo.
export const LIMITES_DA_IMPORTACAO = {
  tamanhoMaximoBytes: 2 * 1024 * 1024,
  linhasMaximas: 5000,
  linhasDaPrevia: 5,
} as const;

export const FormatoDaPlanilhaSchema = z.enum(["csv", "xlsx"]).meta({ id: "FormatoDaPlanilha" });

// Colunas são índices a partir de 0: o cabeçalho pode ter nome repetido ou vazio.
const coluna = z.coerce.number().int().min(0).max(999);

export const ColunasDaImportacaoSchema = z.object({
  colunaDescricao: coluna.meta({ description: "Coluna da descrição (obrigatória)." }),
  colunaCodigo: coluna.optional().meta({ description: "Coluna do NCM ou NBS." }),
  colunaUnidade: coluna.optional().meta({ description: "Sem coluna, os Itens entram como UN." }),
  tipoPadrao: TipoDoItemSchema.default("mercadoria").meta({
    description: "Tipo dos Itens cujo código não diz o tipo (8 dígitos = NCM, 9 = NBS).",
  }),
});

export const PreviaDaPlanilhaSchema = z
  .object({
    formato: FormatoDaPlanilhaSchema,
    colunas: z.array(z.string()).meta({ description: "Nomes do cabeçalho, na ordem." }),
    linhas: z
      .number()
      .int()
      .nonnegative()
      .meta({ description: "Linhas de dados (sem o cabeçalho)." }),
    previa: z.array(z.array(z.string())),
    sugestao: z
      .object({
        colunaDescricao: z.number().int().optional(),
        colunaCodigo: z.number().int().optional(),
        colunaUnidade: z.number().int().optional(),
      })
      .meta({ description: "Colunas reconhecidas pelo nome do cabeçalho." }),
  })
  .meta({ id: "PreviaDaPlanilha" });

export const SituacaoDaLinhaSchema = z.enum(["aceita", "rejeitada"]);

export const ImportacaoSchema = z
  .object({
    id: z.string().meta({ description: "Identificador opaco; o resultado tem URL própria." }),
    empresaId: z.string(),
    arquivo: z.string(),
    formato: FormatoDaPlanilhaSchema,
    colunas: z.array(z.string()),
    lidas: z.number().int().nonnegative(),
    aceitas: z.number().int().nonnegative(),
    rejeitadas: z.number().int().nonnegative(),
    criadaEm: z.iso.datetime(),
  })
  .meta({ id: "Importacao" });

export const LinhaDaImportacaoSchema = z.object({
  linha: z.number().int().positive().meta({ description: "Número da linha na planilha." }),
  situacao: SituacaoDaLinhaSchema,
  motivo: z
    .string()
    .nullable()
    .meta({ description: "Na rejeitada, o motivo; na aceita, um aviso (ex.: código completado)." }),
  celulas: z.array(z.string()).meta({ description: "Conteúdo original, na ordem das colunas." }),
});

export const LinhasDaImportacaoQuerySchema = PaginacaoQuerySchema.extend({
  situacao: z.enum(["aceitas", "rejeitadas"]).optional(),
});

export const ResultadoDaImportacaoSchema = ImportacaoSchema.extend({
  linhas: z.array(LinhaDaImportacaoSchema),
  paginacao: PaginaSchema,
}).meta({ id: "ResultadoDaImportacao" });

export type FormatoDaPlanilha = z.infer<typeof FormatoDaPlanilhaSchema>;
export type PreviaDaPlanilha = z.infer<typeof PreviaDaPlanilhaSchema>;
export type Importacao = z.infer<typeof ImportacaoSchema>;
export type LinhaDaImportacao = z.infer<typeof LinhaDaImportacaoSchema>;
export type ResultadoDaImportacao = z.infer<typeof ResultadoDaImportacaoSchema>;
