import type {
  Aviso,
  AvisosQuerySchema,
  ItemAfetadoPeloAviso,
  ListaDeAvisosSchema,
} from "@conferai/contratos";
import { and, sql as drizzleSql, eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import type { z } from "zod";

type Db = ReturnType<typeof drizzle>;

import { AvisoNaoEncontrado } from "./erros.ts";
import { aviso, itemAfetado } from "./schema.ts";

type LinhaAviso = {
  id: string;
  tipo: "nova_versao_afeta_itens" | "tarefa_concluida";
  titulo: string;
  corpo: string;
  lido: boolean;
  versaoId: string | null;
  empresaId: string | null;
  itemId: string | null;
  referencia: { quantidadeItens?: number; quantidadeEmpresas?: number };
  criadoEm: Date;
};

const paraAviso = (linha: LinhaAviso): Aviso => {
  const referencia = linha.referencia ?? {};
  const criadoEm =
    linha.criadoEm instanceof Date
      ? linha.criadoEm.toISOString()
      : new Date(linha.criadoEm as string).toISOString();
  return {
    id: linha.id,
    tipo: linha.tipo,
    titulo: linha.titulo,
    corpo: linha.corpo,
    lido: linha.lido,
    criadoEm,
    referencia: {
      ...(linha.versaoId && { versaoId: linha.versaoId }),
      ...(linha.empresaId && { empresaId: linha.empresaId }),
      ...(linha.itemId && { itemId: linha.itemId }),
      ...(referencia.quantidadeItens !== undefined && {
        quantidadeItens: referencia.quantidadeItens,
      }),
      ...(referencia.quantidadeEmpresas !== undefined && {
        quantidadeEmpresas: referencia.quantidadeEmpresas,
      }),
    },
  };
};

const buscarAviso = async (conexao: postgres.Sql, contaId: string, id: string) => {
  const [linha] = await conexao<LinhaAviso[]>`
    select
      id,
      tipo,
      titulo,
      corpo,
      lido,
      versao_id as "versaoId",
      empresa_id as "empresaId",
      item_id as "itemId",
      referencia,
      criado_em as "criadoEm"
    from avisos.aviso
    where id = ${id} and conta_id = ${contaId}
  `;
  if (!linha) throw new AvisoNaoEncontrado();
  return linha;
};

export type Avisos = ReturnType<typeof criarAvisos>;

export const criarAvisos = ({ db, conexao }: { db: Db; conexao: postgres.Sql }) => ({
  async listar(
    contaId: string,
    query: z.infer<typeof AvisosQuerySchema>,
  ): Promise<z.infer<typeof ListaDeAvisosSchema>> {
    const { pagina, tamanhoPagina, lidos, tipo } = query;
    const offset = (pagina - 1) * tamanhoPagina;

    const filtros = [eq(aviso.contaId, contaId)];
    if (lidos !== undefined) filtros.push(eq(aviso.lido, lidos === 1));
    if (tipo) filtros.push(eq(aviso.tipo, tipo));

    const contagem = await db
      .select({ total: drizzleSql<number>`count(*)::int` })
      .from(aviso)
      .where(and(...filtros));

    const linhas = await conexao<LinhaAviso[]>`
      select
        id,
        tipo,
        titulo,
        corpo,
        lido,
        versao_id as "versaoId",
        empresa_id as "empresaId",
        item_id as "itemId",
        referencia,
        criado_em as "criadoEm"
      from avisos.aviso
      where conta_id = ${contaId}
        ${lidos !== undefined ? conexao`and lido = ${lidos === 1}` : conexao``}
        ${tipo ? conexao`and tipo = ${tipo}` : conexao``}
      order by criado_em desc
      limit ${tamanhoPagina}
      offset ${offset}
    `;

    const totalItens = contagem[0]?.total ?? 0;
    return {
      avisos: linhas.map(paraAviso),
      paginacao: {
        pagina,
        tamanhoPagina,
        totalItens,
        totalPaginas: Math.ceil(totalItens / tamanhoPagina) || 0,
      },
    };
  },

  async contarNaoLidos(contaId: string) {
    const contagem = await db
      .select({ total: drizzleSql<number>`count(*)::int` })
      .from(aviso)
      .where(and(eq(aviso.contaId, contaId), eq(aviso.lido, false)));
    return { total: contagem[0]?.total ?? 0 };
  },

  async marcarLido(contaId: string, id: string) {
    await buscarAviso(conexao, contaId, id);
    await conexao`
      update avisos.aviso set lido = true
      where id = ${id} and conta_id = ${contaId}
    `;
    return paraAviso({ ...(await buscarAviso(conexao, contaId, id)), lido: true });
  },

  async marcarTodosLidos(contaId: string) {
    await conexao`update avisos.aviso set lido = true where conta_id = ${contaId} and lido = false`;
    return { ok: true as const };
  },

  async itensAfetados(contaId: string, id: string): Promise<{ itens: ItemAfetadoPeloAviso[] }> {
    const linha = await buscarAviso(conexao, contaId, id);
    if (linha.tipo !== "nova_versao_afeta_itens") throw new AvisoNaoEncontrado();

    const linhas = await db
      .select({
        itemId: itemAfetado.itemId,
        empresaId: itemAfetado.empresaId,
        mudancas: itemAfetado.mudancas,
      })
      .from(itemAfetado)
      .where(eq(itemAfetado.avisoId, id));

    return {
      itens: linhas.map((l) => ({
        itemId: l.itemId,
        empresaId: l.empresaId,
        mudancas: l.mudancas,
      })),
    };
  },
});
