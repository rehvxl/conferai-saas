import { randomUUID } from "node:crypto";
import {
  type CadastrarItemSchema,
  type ContagemDeItens,
  type EditarItemSchema,
  type EstadoDoItem,
  type Item,
  type ItensQuerySchema,
  mensagemDoCodigoInvalido,
  normalizarCodigoDoItem,
} from "@conferai/contratos";
import { and, asc, count, desc, eq, ilike, or, type SQL, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import { EmpresaAtendidaArquivada, type EmpresasAtendidas } from "../empresas-atendidas/index.ts";
import { RequisicaoInvalida } from "../erros.ts";
import { ItemNaoEncontrado } from "./erros.ts";
import { item } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Linha = typeof item.$inferSelect;
type Cadastro = z.infer<typeof CadastrarItemSchema>;
type Edicao = z.infer<typeof EditarItemSchema>;
type Filtro = z.infer<typeof ItensQuerySchema>;

export type DependenciasCatalogo = {
  db: Db;
  empresasAtendidas: Pick<EmpresasAtendidas, "obter">;
};

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const escaparLike = (texto: string) =>
  texto.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");

// #30: o estado da Classificação passa a vir do módulo `classificacao`; até lá todo Item está sem
// Classificação. As duas funções abaixo são o único ponto que sabe disso.
const ESTADO_ATUAL: EstadoDoItem = "sem-classificacao";
const contagemDe = (total: number): ContagemDeItens => ({
  todos: total,
  semClassificacao: total,
  sugeridas: 0,
  aRevisar: 0,
  confirmadas: 0,
});
// `sugerida` traz também as a revisar (D5).
const noEstado = (estado: EstadoDoItem | undefined): SQL | undefined =>
  !estado || estado === ESTADO_ATUAL ? undefined : sql`false`;

const paraItem = (l: Linha): Item => ({
  id: l.id,
  empresaId: l.empresaId,
  descricao: l.descricao,
  tipo: l.tipo,
  codigo: l.codigo,
  unidade: l.unidade,
  estado: ESTADO_ATUAL,
  criadoEm: l.criadoEm.toISOString(),
});

const codigoValido = (tipo: Linha["tipo"], codigo: string | null) => {
  const normalizado = normalizarCodigoDoItem(tipo, codigo);
  if (normalizado === undefined)
    throw new RequisicaoInvalida([{ caminho: "codigo", mensagem: mensagemDoCodigoInvalido(tipo) }]);
  return normalizado;
};

// Interface pública do módulo. Toda função recebe o `contaId` da sessão e o põe em todo `where`; a Empresa
// atendida é conferida pela interface pública de `empresasAtendidas`: de outra Conta é "não encontrada".
// Descrição de Item nunca vai a log.
export const criarCatalogo = ({ db, empresasAtendidas }: DependenciasCatalogo) => {
  const daEmpresa = (contaId: string, empresaId: string) =>
    and(eq(item.contaId, contaId), eq(item.empresaId, empresaId));

  // Escrever numa Empresa atendida arquivada não vale: ela é só leitura até desarquivar.
  const exigirEscrita = async (contaId: string, empresaId: string) => {
    if ((await empresasAtendidas.obter(contaId, empresaId)).arquivada)
      throw new EmpresaAtendidaArquivada();
  };

  const buscar = async (contaId: string, empresaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(item)
      .where(and(daEmpresa(contaId, empresaId), eq(item.id, id)));
    if (!linha) throw new ItemNaoEncontrado();
    return linha;
  };

  const totalDaEmpresa = async (contaId: string, empresaId: string) => {
    const [linha] = await db
      .select({ total: count() })
      .from(item)
      .where(daEmpresa(contaId, empresaId));
    return linha?.total ?? 0;
  };

  const cadastrar = async (contaId: string, empresaId: string, dados: Cadastro) => {
    await exigirEscrita(contaId, empresaId);
    const [novo] = await db
      .insert(item)
      .values({
        id: randomUUID(),
        contaId,
        empresaId,
        descricao: dados.descricao,
        tipo: dados.tipo,
        codigo: codigoValido(dados.tipo, dados.codigo ?? null),
        unidade: dados.unidade,
        buscaDescricao: normalizar(dados.descricao),
      })
      .returning();
    return paraItem(novo as Linha);
  };

  const obter = async (contaId: string, empresaId: string, id: string) => {
    await empresasAtendidas.obter(contaId, empresaId);
    return paraItem(await buscar(contaId, empresaId, id));
  };

  const listar = async (contaId: string, empresaId: string, f: Filtro) => {
    await empresasAtendidas.obter(contaId, empresaId);
    const q = f.q ? normalizar(f.q) : "";
    const digitos = f.q?.replace(/[.\s-]/g, "") ?? "";
    const onde = and(
      daEmpresa(contaId, empresaId),
      noEstado(f.estado),
      q
        ? or(
            ilike(item.buscaDescricao, `%${escaparLike(q)}%`),
            /^\d{2,}$/.test(digitos) ? ilike(item.codigo, `${escaparLike(digitos)}%`) : undefined,
          )
        : undefined,
    );
    const sentido = f.ordem.startsWith("-") ? desc : asc;
    const campo = f.ordem.replace("-", "");
    // Todo Item tem o mesmo estado até a #30: ordenar por estado cai na descrição.
    // Item sem código vai para o fim nos dois sentidos.
    const ordem =
      campo === "codigo"
        ? [
            f.ordem === "codigo"
              ? sql`${item.codigo} asc nulls last`
              : sql`${item.codigo} desc nulls last`,
            asc(item.descricao),
          ]
        : [sentido(item.descricao)];
    const [linhas, [filtrados], total] = await Promise.all([
      db
        .select()
        .from(item)
        .where(onde)
        .orderBy(...ordem, asc(item.id))
        .limit(f.tamanhoPagina)
        .offset((f.pagina - 1) * f.tamanhoPagina),
      db.select({ total: count() }).from(item).where(onde),
      totalDaEmpresa(contaId, empresaId),
    ]);
    const totalItens = filtrados?.total ?? 0;
    return {
      itens: linhas.map(paraItem),
      paginacao: {
        pagina: f.pagina,
        tamanhoPagina: f.tamanhoPagina,
        totalItens,
        totalPaginas: Math.ceil(totalItens / f.tamanhoPagina),
      },
      contagens: contagemDe(total),
    };
  };

  const editar = async (contaId: string, empresaId: string, id: string, dados: Edicao) => {
    await exigirEscrita(contaId, empresaId);
    const atual = await buscar(contaId, empresaId, id);
    const tipo = dados.tipo ?? atual.tipo;
    // Mudar só o tipo confere o código que já estava gravado contra o tamanho do novo tipo.
    const codigo = codigoValido(tipo, dados.codigo !== undefined ? dados.codigo : atual.codigo);
    const [linha] = await db
      .update(item)
      .set({
        ...(dados.descricao !== undefined && {
          descricao: dados.descricao,
          buscaDescricao: normalizar(dados.descricao),
        }),
        ...(dados.unidade !== undefined && { unidade: dados.unidade }),
        tipo,
        codigo,
        atualizadoEm: new Date(),
      })
      .where(and(daEmpresa(contaId, empresaId), eq(item.id, id)))
      .returning();
    return paraItem(linha as Linha);
  };

  const excluir = async (contaId: string, empresaId: string, id: string) => {
    await exigirEscrita(contaId, empresaId);
    const apagados = await db
      .delete(item)
      .where(and(daEmpresa(contaId, empresaId), eq(item.id, id)))
      .returning({ id: item.id });
    if (apagados.length === 0) throw new ItemNaoEncontrado();
  };

  // Cadastro em massa (importação de planilha, #29), tudo ou nada. Item já no catálogo ou repetido antes
  // no próprio lote (mesma descrição, sem acento nem caixa, e mesmo código) não entra; o existente nunca é
  // alterado. `dados` já vem validado pelo `CadastrarItemSchema`. Devolve um resultado por entrada.
  // shortcut: duplicidade conferida em memória, sem índice único; duas importações simultâneas da mesma
  // Empresa podem duplicar, o que se resolve com um índice parcial se virar problema real.
  const cadastrarEmLote = async (contaId: string, empresaId: string, dados: Cadastro[]) => {
    await exigirEscrita(contaId, empresaId);
    const chave = (descricao: string, codigo: string | null) =>
      `${normalizar(descricao).replace(/\s+/g, " ")}|${codigo ?? ""}`;
    const existentes = new Set(
      (
        await db
          .select({ d: item.buscaDescricao, c: item.codigo })
          .from(item)
          .where(daEmpresa(contaId, empresaId))
      ).map((l) => chave(l.d, l.c)),
    );
    const vistos = new Map<string, number>();
    const novos: (typeof item.$inferInsert)[] = [];
    const resultado = dados.map(
      (d, i): { criado: true } | { criado: false; repeteIndice?: number } => {
        const codigo = codigoValido(d.tipo, d.codigo ?? null);
        const k = chave(d.descricao, codigo);
        if (existentes.has(k)) return { criado: false };
        const anterior = vistos.get(k);
        if (anterior !== undefined) return { criado: false, repeteIndice: anterior };
        vistos.set(k, i);
        novos.push({
          id: randomUUID(),
          contaId,
          empresaId,
          descricao: d.descricao,
          tipo: d.tipo,
          codigo,
          unidade: d.unidade,
          buscaDescricao: normalizar(d.descricao),
        });
        return { criado: true };
      },
    );
    await db.transaction(async (tx) => {
      for (let i = 0; i < novos.length; i += 1000)
        await tx.insert(item).values(novos.slice(i, i + 1000));
    });
    return resultado;
  };

  // Contagens de todas as Empresas atendidas da Conta de uma vez (listas e cabeçalhos da web).
  const contagensDaConta = async (contaId: string) => {
    const linhas = await db
      .select({ empresaId: item.empresaId, total: count() })
      .from(item)
      .where(eq(item.contaId, contaId))
      .groupBy(item.empresaId);
    return {
      empresas: linhas.map((l) => ({ empresaId: l.empresaId, contagens: contagemDe(l.total) })),
    };
  };

  return { cadastrar, cadastrarEmLote, obter, listar, editar, excluir, contagensDaConta };
};

export type Catalogo = ReturnType<typeof criarCatalogo>;
