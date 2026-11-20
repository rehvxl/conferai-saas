import type { OpenAPIHono } from "@hono/zod-openapi";
import { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import type { z } from "zod";
import type { Ambiente } from "./ambiente.ts";
import type { Nucleo } from "./config.ts";
import type { JobReservado } from "./fila/fila.ts";
import type { Logger } from "./logs.ts";
import type { Portas } from "./portas.ts";

// Convenção de módulos da API (docs/arquitetura.md, "Módulos da API"): cada módulo descreve a si mesmo num
// `modulo.ts` do próprio diretório e entra em `modulos.ts` com uma linha. O núcleo (`app.ts`, `main.ts`,
// `config.ts`, o worker e o harness de testes) só percorre a lista.
//
// O que o módulo acrescenta aos tipos do núcleo, ele declara no próprio `modulo.ts`, por declaration merging
// (`declare module "../modulo.ts" { interface DependenciasDosModulos { ... } }`).

// O que `criarApp` recebe além do núcleo (configuração e substituições de teste de cada módulo).
// biome-ignore lint/suspicious/noEmptyInterface: ponto de extensão por declaration merging, cada módulo acrescenta as suas chaves
export interface DependenciasDosModulos {}
// O serviço que `criar` devolve, por nome do módulo; os outros módulos o leem em `contexto.servicos`.
// biome-ignore lint/suspicious/noEmptyInterface: ponto de extensão por declaration merging, cada módulo acrescenta o seu serviço
export interface ServicosDosModulos {}
// Portas que a API exige para subir (as demais de `Portas` são opcionais).
// biome-ignore lint/suspicious/noEmptyInterface: ponto de extensão por declaration merging, cada módulo acrescenta as suas portas
export interface PortasObrigatorias {}

export type Dependencias = {
  sql: postgres.Sql;
  log: Logger;
  portas: Portas & PortasObrigatorias;
  // Relógio injetável: o mês do consumo e o fim das concessões dependem dele.
  agora?: () => Date;
} & DependenciasDosModulos;

export type Contexto = {
  sql: postgres.Sql;
  db: ReturnType<typeof drizzle>;
  log: Logger;
  agora?: () => Date;
  portas: Dependencias["portas"];
  dependencias: Dependencias;
  // Serviços dos módulos, criados na primeira leitura (a ordem da lista não importa); ler um serviço de
  // dentro da própria criação, direta ou indiretamente, é um ciclo e lança erro.
  servicos: ServicosDosModulos;
};

export type ContextoDeJob = { sql: postgres.Sql; log: Logger; portas: Portas; job: JobReservado };

// Objeto JSON serializável com os dados de uma Conta num módulo (exportação LGPD).
export type DadosExportacaoConta = Record<string, unknown>;
type Db = ReturnType<typeof drizzle>;
// Transação Drizzle passada entre os ganchos de exclusão LGPD na mesma `db.transaction`.
export type TransacaoDoModulo = Parameters<Parameters<Db["transaction"]>[0]>[0];

// A parte do módulo que roda no worker (`pnpm worker`).
export type ModuloWorker<B extends z.ZodType = z.ZodType> = {
  // Variáveis de ambiente que só o worker lê.
  ambiente?: B;
  portas?(env: z.output<B>): Partial<Portas>;
  // Executores de job por tipo (`fila_job.tipo`); um tipo pertence a um só módulo.
  jobs?: Record<string, (contexto: ContextoDeJob) => Promise<void>>;
  // Agendamentos do módulo; devolve a função que o para.
  agendar?(contexto: { sql: postgres.Sql; log: Logger; env: z.output<B> }): () => void;
};

// Métodos (e não propriedades) para a lista aceitar `Modulo<A, B>` de esquemas diferentes.
export type Modulo<A extends z.ZodType = z.ZodType, B extends z.ZodType = z.ZodType> = {
  // Chave do serviço em `servicos` e do contexto do Hono; também o nome do arquivo de fake no harness.
  nome: string;
  // Variáveis de ambiente do módulo; `config.ts` só compõe os esquemas.
  ambiente?: A;
  // Implementações reais das portas, a partir do ambiente (em teste entram os fakes do harness).
  portas?(env: z.output<A>, base: { log: Logger }): Partial<Portas>;
  // Do ambiente para o que `criarApp` recebe deste módulo.
  dependencias?(
    env: z.output<A>,
    base: { log: Logger; nucleo: Nucleo },
  ): Partial<DependenciasDosModulos>;
  // Middlewares do módulo que valem para a API toda; entram antes dos serviços e do log de requisição.
  middleware?(app: OpenAPIHono<Ambiente>, contexto: Contexto): void;
  criar?(contexto: Contexto): unknown;
  rotas?(app: OpenAPIHono<Ambiente>, contexto: Contexto): void;
  worker?: ModuloWorker<B>;
  // LGPD: exportação e exclusão de dados da Conta (docs/arquitetura/lgpd.md). Módulos sem dado de Conta
  // não declaram os ganchos; o orquestrador `lgpd` percorre `modulos` e chama quem tiver.
  exportarDadosDaConta?(contaId: string, db: Contexto["db"]): Promise<DadosExportacaoConta>;
  excluirDadosDaConta?(contaId: string, tx: TransacaoDoModulo): Promise<void>;
};

// União de tipos para interseção (a configuração de todos os módulos numa só).
export type Intersecao<U> = (U extends unknown ? (x: U) => void : never) extends (
  x: infer I,
) => void
  ? I
  : never;

// Esquema de módulo sem variáveis de ambiente.
type SemVariaveis = z.ZodObject<Record<never, never>>;

// Só fixa os tipos do descritor; devolve o que recebeu.
export const definirModulo = <
  A extends z.ZodType = SemVariaveis,
  B extends z.ZodType = SemVariaveis,
>(
  modulo: Modulo<A, B>,
): Modulo<A, B> => modulo;

// Monta o contexto e cria, na hora, os serviços de todos os módulos.
export const montarContexto = (dependencias: Dependencias, lista: readonly Modulo[]): Contexto => {
  const { sql, log, portas, agora } = dependencias;
  const servicos = {} as ServicosDosModulos;
  const criados = new Map<string, unknown>();
  const criando = new Set<string>();
  const contexto: Contexto = { sql, db: drizzle(sql), log, agora, portas, dependencias, servicos };
  for (const modulo of lista) {
    if (!modulo.criar) continue;
    Object.defineProperty(servicos, modulo.nome, {
      enumerable: true,
      get: () => {
        if (!criados.has(modulo.nome)) {
          if (criando.has(modulo.nome))
            throw new Error(`ciclo na criação do módulo ${modulo.nome}`);
          criando.add(modulo.nome);
          criados.set(modulo.nome, modulo.criar?.(contexto));
          criando.delete(modulo.nome);
        }
        return criados.get(modulo.nome);
      },
    });
  }
  return contexto;
};
