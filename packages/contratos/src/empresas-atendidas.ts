import { z } from "zod";
import { problemaDoCnpj } from "./cnpj.ts";
import { PaginacaoQuerySchema, PaginaSchema } from "./tabelas.ts";

// O CNPJ viaja só no corpo das requisições (nunca na URL: Q4); o recurso é endereçado pelo id opaco.
export const CnpjSchema = z
  .string()
  .refine((c) => problemaDoCnpj(c) === null, "CNPJ inválido")
  .meta({
    id: "Cnpj",
    description:
      "CNPJ numérico ou alfanumérico, com ou sem máscara; a API valida os dígitos verificadores.",
    example: "11.222.333/0001-81",
  });

export const RegimeSchema = z
  .enum(["Lucro Presumido", "Lucro Real", "Simples Nacional"])
  .meta({ id: "Regime" });

export const SituacaoCadastralSchema = z
  .enum(["ativa", "suspensa", "inapta", "baixada"])
  .meta({ id: "SituacaoCadastral", description: "Situação do CNPJ na Receita Federal." });

const texto = (max: number) => z.string().trim().max(max);

// Campos editáveis (história 27); o CNPJ não muda.
export const DadosDaEmpresaSchema = z.object({
  razaoSocial: texto(200).min(1),
  nomeFantasia: texto(200),
  cnae: texto(20).min(1).meta({ example: "4691-5/00" }),
  municipio: texto(120).min(1),
  uf: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "UF inválida"),
  regime: RegimeSchema,
});

export const ConsultaCnpjSchema = z.object({ cnpj: CnpjSchema }).meta({ id: "ConsultaCnpj" });

// O regime não vem da fonte pública (só a opção pelo Simples): fora dele, o contador escolhe.
export const DadosPublicosDoCnpjSchema = DadosDaEmpresaSchema.extend({
  regime: RegimeSchema.nullable(),
  situacaoCadastral: SituacaoCadastralSchema,
}).meta({ id: "DadosPublicosDoCnpj" });

export const CadastrarEmpresaAtendidaSchema = DadosDaEmpresaSchema.extend({
  cnpj: CnpjSchema,
}).meta({ id: "CadastrarEmpresaAtendida" });

export const EditarEmpresaAtendidaSchema = DadosDaEmpresaSchema.partial()
  .extend({ arquivada: z.boolean().optional() })
  .refine((d) => Object.keys(d).length > 0, "Informe ao menos um campo")
  .meta({
    id: "EditarEmpresaAtendida",
    description:
      "Edita os dados e/ou arquiva (`arquivada: true`) ou desarquiva (`false`). Empresa arquivada é só leitura: para editar os dados, desarquive antes.",
  });

export const EmpresaAtendidaSchema = DadosDaEmpresaSchema.extend({
  id: z.string().meta({ description: "Identificador opaco, usado nas rotas no lugar do CNPJ." }),
  cnpj: z.string().meta({ description: "14 caracteres, sem máscara." }),
  situacaoCadastral: SituacaoCadastralSchema,
  arquivada: z.boolean(),
  criadaEm: z.iso.datetime(),
}).meta({ id: "EmpresaAtendida" });

export const EmpresasAtendidasQuerySchema = PaginacaoQuerySchema.extend({
  q: z.string().trim().min(1).optional().meta({
    description: "Parte da razão social ou do nome fantasia; ou 3+ caracteres do CNPJ.",
  }),
  situacao: z.enum(["ativas", "arquivadas", "todas"]).default("ativas"),
  regime: RegimeSchema.optional(),
  ordem: z.enum(["razao", "regime", "recentes"]).default("razao"),
});

export const ListaDeEmpresasAtendidasSchema = z
  .object({ empresas: z.array(EmpresaAtendidaSchema), paginacao: PaginaSchema })
  .meta({ id: "ListaDeEmpresasAtendidas" });

export type Regime = z.infer<typeof RegimeSchema>;
export type SituacaoCadastral = z.infer<typeof SituacaoCadastralSchema>;
export type DadosPublicosDoCnpj = z.infer<typeof DadosPublicosDoCnpjSchema>;
export type EmpresaAtendida = z.infer<typeof EmpresaAtendidaSchema>;
