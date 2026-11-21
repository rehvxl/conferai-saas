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
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  notInArray,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import type { Classificacoes, DaClassificacao } from "../classificacao/index.ts";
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
  // Função, e não o serviço: o `classificacao` também depende do `catalogo`, e ler os dois ao criá-los é ciclo.
  classificacao: () => Pick<
    Classificacoes,
    "atuais" | "contagensDaConta" | "exigirCodigoLivre" | "reavaliar" | "liberarParaExclusao"
  >;
};

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const escaparLike = (texto: string) =>
  texto.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");

const contagemDe = (
  total: number,
  c: { sugeridas: number; aRevisar: number; confirmadas: number } = {
    sugeridas: 0,
    aRevisar: 0,
    confirmadas: 0,
  },
): ContagemDeItens => ({
  todos: total,
  semClassificacao: total - c.sugeridas - c.confirmadas,
  ...c,
});

const contagensDe = (atuais: Map<string, DaClassificacao>) => {
  const c = { sugeridas: 0, aRevisar: 0, confirmadas: 0 };
  for (const { estado } of atuais.values()) {
    if (estado === "confirmada") c.confirmadas++;
    else {
      c.sugeridas++;
      if (estado === "a-revisar") c.aRevisar++;
    }
  }
  return c;
};

// Ordem do estado: sem Classificação, sugerida, a revisar, confirmada.
const RANKING: Record<EstadoDoItem, number> = {
  "sem-classificacao": 0,
  sugerida: 1,
  "a-revisar": 2,
  confirmada: 3,
};

const paraItem = (l: Linha, atual?: DaClassificacao): Item => ({
  id: l.id,
  empresaId: l.empresaId,
  descricao: l.descricao,
  tipo: l.tipo,
  codigo: l.codigo,
  unidade: l.unidade,
  estado: atual?.estado ?? "sem-classificacao",
  classificacao: atual?.resumo ?? null,
  criadoEm: l.criadoEm.toISOString(),
});

const dadosDe = (l: Linha) => ({
  id: l.id,
  tipo: l.tipo,
  codigo: l.codigo,
  descricao: l.descricao,
  unidade: l.unidade,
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
export const criarCatalogo = ({ db, empresasAtendidas, classificacao }: DependenciasCatalogo) => {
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
    const criado = novo as Linha;
    // Com resposta única da tabela, a Classificação nasce sugerida pela regra.
    await classificacao().reavaliar(contaId, empresaId, dadosDe(criado));
    return comEstado(contaId, criado);
  };

  const comEstado = async (contaId: string, l: Linha) =>
    paraItem(l, (await classificacao().atuais(contaId, l.empresaId, l.id)).get(l.id));

  const obter = async (contaId: string, empresaId: string, id: string) => {
    await empresasAtendidas.obter(contaId, empresaId);
    return comEstado(contaId, await buscar(contaId, empresaId, id));
  };

  // O que o módulo `classificacao` precisa do Item, sem o estado dele (que vem dele mesmo).
  const idsSemClassificacao = async (contaId: string, empresaId: string) => {
    await empresasAtendidas.obter(contaId, empresaId);
    const classificados = new Set<string>([
      ...(await classificacao().atuais(contaId, empresaId)).keys(),
    ]);
    const linhas = await db
      .select({ id: item.id })
      .from(item)
      .where(daEmpresa(contaId, empresaId))
      .orderBy(asc(item.descricao), asc(item.id));
    return linhas.filter((l) => !classificados.has(l.id)).map((l) => l.id);
  };

  const dadosDoItem = async (contaId: string, empresaId: string, id: string) => {
    await empresasAtendidas.obter(contaId, empresaId);
    return dadosDe(await buscar(contaId, empresaId, id));
  };

  const listar = async (contaId: string, empresaId: string, f: Filtro) => {
    await empresasAtendidas.obter(contaId, empresaId);
    const atuais = await classificacao().atuais(contaId, empresaId);
    const idsNoEstado = (e: EstadoDoItem) =>
      [...atuais]
        .filter(([, a]) => (e === "sugerida" ? a.estado !== "confirmada" : a.estado === e))
        .map(([id]) => id);
    const idsExato = (e: EstadoDoItem) =>
      [...atuais].filter(([, a]) => a.estado === e).map(([id]) => id);
    const idsClassificados = [...atuais.keys()];
    const noEstado = (e: EstadoDoItem | undefined): SQL | undefined =>
      !e
        ? undefined
        : e === "sem-classificacao"
          ? idsClassificados.length > 0
            ? notInArray(item.id, idsClassificados)
            : undefined
          : inArray(item.id, idsNoEstado(e));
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
    // Item sem código vai para o fim nos dois sentidos.
    const posto = sql`case ${sql.join(
      (["confirmada", "a-revisar", "sugerida"] as const).map(
        (e) => sql`when ${inArray(item.id, idsExato(e))} then ${RANKING[e]}`,
      ),
      sql` `,
    )} else 0 end`;
    const ordem =
      campo === "codigo"
        ? [
            f.ordem === "codigo"
              ? sql`${item.codigo} asc nulls last`
              : sql`${item.codigo} desc nulls last`,
            asc(item.descricao),
          ]
        : campo === "estado"
          ? [sentido(posto), asc(item.descricao)]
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
      itens: linhas.map((l) => paraItem(l, atuais.get(l.id))),
      paginacao: {
        pagina: f.pagina,
        tamanhoPagina: f.tamanhoPagina,
        totalItens,
        totalPaginas: Math.ceil(totalItens / f.tamanhoPagina),
      },
      contagens: contagemDe(total, contagensDe(atuais)),
    };
  };

  const editar = async (contaId: string, empresaId: string, id: string, dados: Edicao) => {
    await exigirEscrita(contaId, empresaId);
    const atual = await buscar(contaId, empresaId, id);
    const tipo = dados.tipo ?? atual.tipo;
    // Mudar só o tipo confere o código que já estava gravado contra o tamanho do novo tipo.
    const codigo = codigoValido(tipo, dados.codigo !== undefined ? dados.codigo : atual.codigo);
    const mudouCodigo = codigo !== atual.codigo || tipo !== atual.tipo;
    // A Classificação confirmada precisa ser reaberta antes de o NCM ou NBS mudar.
    if (mudouCodigo) await classificacao().exigirCodigoLivre(contaId, id);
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
    const editado = linha as Linha;
    if (mudouCodigo) await classificacao().reavaliar(contaId, empresaId, dadosDe(editado));
    return comEstado(contaId, editado);
  };

  // Excluir não apaga histórico de Classificação: o Item com decisão de uma Conta (confirmada, corrigida,
  // reaberta ou revisada) não sai (409); com só a sugestão automática, ela sai junto.
  const excluir = async (contaId: string, empresaId: string, id: string) => {
    await exigirEscrita(contaId, empresaId);
    await buscar(contaId, empresaId, id);
    await classificacao().liberarParaExclusao(contaId, id);
    const apagados = await db
      .delete(item)
      .where(and(daEmpresa(contaId, empresaId), eq(item.id, id)))
      .returning({ id: item.id });
    if (apagados.length === 0) throw new ItemNaoEncontrado();
  };

  // Cadastro em massa (importação de planilha, #29), tudo ou nada. Item já no catálogo ou repetido antes
  // no próprio lote (mesma descrição, sem acento nem caixa, e mesmo código) não entra; o existente nunca é
  // alterado. `dados` já vem validado pelo `CadastrarItemSchema`. Devolve um resultado por entrada.
  const cadastrarEmLote = async (contaId: string, empresaId: string, dados: Cadastro[]) => {
    await exigirEscrita(contaId, empresaId);
    const chave = (descricao: string, codigo: string | null) =>
      `${normalizar(descricao).replace(/\s+/g, " ")}|${codigo ?? ""}`;
    const novos: (typeof item.$inferInsert)[] = [];
    // A trava por Empresa atendida faz duas importações simultâneas lerem e gravarem em fila: sem ela,
    // as duas viam o mesmo catálogo e gravavam os mesmos Itens.
    const resultado = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`catalogo:${empresaId}`}))`);
      const existentes = new Set(
        (
          await tx
            .select({ d: item.buscaDescricao, c: item.codigo })
            .from(item)
            .where(daEmpresa(contaId, empresaId))
        ).map((l) => chave(l.d, l.c)),
      );
      const vistos = new Map<string, number>();
      const r = dados.map((d, i): { criado: true } | { criado: false; repeteIndice?: number } => {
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
      });
      for (let i = 0; i < novos.length; i += 1000)
        await tx.insert(item).values(novos.slice(i, i + 1000));
      return r;
    });
    // Como no cadastro um a um: com resposta única da tabela a Classificação nasce sugerida pela regra.
    // shortcut: uma a uma, em sequência; para na primeira vez que o Plano não tem mais vaga (cada Item
    // depois dele só repetiria a consulta). Lotes grandes pedem job no worker quando a IA entrar.
    for (const n of novos) {
      const { semVaga } = await classificacao().reavaliar(contaId, empresaId, dadosDe(n as Linha));
      if (semVaga) break;
    }
    return resultado;
  };

  // Contagens de todas as Empresas atendidas da Conta de uma vez (listas e cabeçalhos da web).
  const contagensDaConta = async (contaId: string) => {
    const linhas = await db
      .select({ empresaId: item.empresaId, total: count() })
      .from(item)
      .where(eq(item.contaId, contaId))
      .groupBy(item.empresaId);
    const classificadas = await classificacao().contagensDaConta(contaId);
    return {
      empresas: linhas.map((l) => ({
        empresaId: l.empresaId,
        contagens: contagemDe(l.total, classificadas.get(l.empresaId)),
      })),
    };
  };

  return {
    cadastrar,
    cadastrarEmLote,
    obter,
    dadosDoItem,
    idsSemClassificacao,
    listar,
    editar,
    excluir,
    contagensDaConta,
  };
};

export type Catalogo = ReturnType<typeof criarCatalogo>;
