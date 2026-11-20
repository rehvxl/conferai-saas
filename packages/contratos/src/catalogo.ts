import { z } from "zod";
import { ResumoDaClassificacaoSchema } from "./classificacao.ts";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

export const TipoDoItemSchema = z.enum(["mercadoria", "servico"]).meta({
  id: "TipoDoItem",
  description: "Mercadoria (NCM, 8 dígitos) ou serviço (NBS, 9 dígitos).",
});

// Estado da Classificação do Item. "A revisar" é parte das sugeridas (D5).
export const EstadoDoItemSchema = z
  .enum(["sem-classificacao", "sugerida", "a-revisar", "confirmada"])
  .meta({ id: "EstadoDoItem" });

const digitosDoCodigo = { mercadoria: 8, servico: 9 } as const;

// NCM ou NBS é opcional (história 31): vazio vira "sem código". Com valor, só dígitos (com ou sem máscara)
// e o tamanho do tipo. Devolve o código sem máscara (`null` se vazio) ou `undefined` se inválido.
export const normalizarCodigoDoItem = (tipo: "mercadoria" | "servico", codigo: string | null) => {
  const digitos = (codigo ?? "").replace(/[.\s-]/g, "");
  if (!digitos) return null;
  return /^\d+$/.test(digitos) && digitos.length === digitosDoCodigo[tipo] ? digitos : undefined;
};

export const mensagemDoCodigoInvalido = (tipo: "mercadoria" | "servico") =>
  `O ${tipo === "servico" ? "NBS" : "NCM"} tem ${digitosDoCodigo[tipo]} dígitos. Confira ou deixe em branco.`;

const descricao = z
  .string()
  .trim()
  .min(1, "Informe a descrição do Item")
  .max(500, "A descrição tem no máximo 500 caracteres");
const unidade = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Informe a unidade")
  .max(10, "A unidade tem no máximo 10 caracteres")
  .meta({ example: "UN" });
const codigo = z
  .string()
  .trim()
  .max(20)
  .nullish()
  .meta({ description: "NCM ou NBS, com ou sem máscara; vazio = sem código." });

export const CadastrarItemSchema = z
  .object({ descricao, tipo: TipoDoItemSchema, codigo, unidade })
  .refine((d) => normalizarCodigoDoItem(d.tipo, d.codigo ?? null) !== undefined, {
    path: ["codigo"],
    error: (i) => mensagemDoCodigoInvalido((i.input as { tipo: "mercadoria" | "servico" }).tipo),
  })
  .meta({ id: "CadastrarItem" });

// O código é conferido contra o tipo já gravado quando só um dos dois muda (no serviço).
export const EditarItemSchema = z
  .object({ descricao, tipo: TipoDoItemSchema, codigo, unidade })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Informe ao menos um campo")
  .meta({ id: "EditarItem" });

export const ItemSchema = z
  .object({
    id: z.string().meta({ description: "Identificador opaco." }),
    empresaId: z.string(),
    descricao: z.string(),
    tipo: TipoDoItemSchema,
    codigo: z.string().nullable().meta({ description: "NCM ou NBS informado, sem máscara." }),
    unidade: z.string(),
    estado: EstadoDoItemSchema,
    classificacao: ResumoDaClassificacaoSchema.nullable().meta({
      description: "A Classificação atual; o histórico e a base legal vêm de `/classificacao`.",
    }),
    criadoEm: z.iso.datetime(),
  })
  .meta({ id: "Item" });

export const ContagemDeItensSchema = z
  .object({
    todos: z.number().int().nonnegative(),
    semClassificacao: z.number().int().nonnegative(),
    sugeridas: z.number().int().nonnegative().meta({ description: "Inclui as a revisar." }),
    aRevisar: z.number().int().nonnegative(),
    confirmadas: z.number().int().nonnegative(),
  })
  .meta({ id: "ContagemDeItens" });

export const ItensQuerySchema = PaginacaoQuerySchema.extend({
  q: z.string().trim().min(1).optional().meta({ description: "Parte da descrição ou do NCM/NBS." }),
  estado: EstadoDoItemSchema.optional().meta({
    description: "Estado da Classificação; `sugerida` traz também as a revisar.",
  }),
  ordem: z
    .enum(["descricao", "-descricao", "codigo", "-codigo", "estado", "-estado"])
    .default("descricao"),
});

export const ListaDeItensSchema = z
  .object({
    itens: z.array(ItemSchema),
    paginacao: PaginaSchema,
    contagens: ContagemDeItensSchema.meta({
      description: "Contagem por estado de todos os Itens da Empresa atendida, sem o filtro.",
    }),
  })
  .meta({ id: "ListaDeItens" });

export const ContagensDaContaSchema = z
  .object({
    empresas: z.array(z.object({ empresaId: z.string(), contagens: ContagemDeItensSchema })),
  })
  .meta({
    id: "ContagensDeItensDaConta",
    description: "Contagens por Empresa atendida; quem não tem Item fica de fora.",
  });

export type TipoDoItem = z.infer<typeof TipoDoItemSchema>;
export type EstadoDoItem = z.infer<typeof EstadoDoItemSchema>;
export type Item = z.infer<typeof ItemSchema>;
export type ContagemDeItens = z.infer<typeof ContagemDeItensSchema>;
