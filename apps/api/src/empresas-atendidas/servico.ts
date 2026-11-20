import { randomUUID } from "node:crypto";
import {
  type CadastrarEmpresaAtendidaSchema,
  type DadosPublicosDoCnpj,
  type EditarEmpresaAtendidaSchema,
  type EmpresaAtendida,
  type EmpresasAtendidasQuerySchema,
  limparCnpj,
} from "@conferai/contratos";
import { and, asc, count, desc, eq, isNotNull, isNull, like, or, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import type { Planos } from "../planos/index.ts";
import {
  CnpjBaixado,
  CnpjNaoEncontrado,
  EmpresaAtendidaArquivada,
  EmpresaAtendidaJaCadastrada,
  EmpresaAtendidaNaoEncontrada,
} from "./erros.ts";
import type { PortaCnpj } from "./porta-cnpj.ts";
import { empresaAtendida } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Linha = typeof empresaAtendida.$inferSelect;

export type DependenciasEmpresasAtendidas = {
  db: Db;
  planos: Pick<Planos, "exigirVagaParaEmpresa">;
  cnpj: PortaCnpj;
};

// Empresas atendidas da Conta, arquivadas inclusive (Q12). Quem mede o limite (planos) recebe isto de
// `criarApp`: o módulo dono da tabela é quem a conta, e planos não lê tabela alheia.
export const contarEmpresasDaConta = async (db: Db, contaId: string) => {
  const [linha] = await db
    .select({ total: count() })
    .from(empresaAtendida)
    .where(eq(empresaAtendida.contaId, contaId));
  return linha?.total ?? 0;
};

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const escaparLike = (texto: string) =>
  texto.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");

const paraEmpresa = (l: Linha): EmpresaAtendida => ({
  id: l.id,
  cnpj: l.cnpj,
  razaoSocial: l.razaoSocial,
  nomeFantasia: l.nomeFantasia,
  cnae: l.cnae,
  municipio: l.municipio,
  uf: l.uf,
  regime: l.regime,
  situacaoCadastral: l.situacaoCadastral,
  arquivada: l.arquivadaEm !== null,
  criadaEm: l.criadaEm.toISOString(),
});

type Cadastro = z.infer<typeof CadastrarEmpresaAtendidaSchema>;
type Edicao = z.infer<typeof EditarEmpresaAtendidaSchema>;
type Filtro = z.infer<typeof EmpresasAtendidasQuerySchema>;

// Interface pública do módulo. Toda função recebe o `contaId` da sessão e o põe em todo `where`: empresa de
// outra Conta é "não encontrada", igual à que não existe.
export const criarEmpresasAtendidas = ({ db, planos, cnpj }: DependenciasEmpresasAtendidas) => {
  const consultarCnpj = async (texto: string): Promise<DadosPublicosDoCnpj> => {
    const dados = await cnpj.consultar(limparCnpj(texto));
    if (!dados) throw new CnpjNaoEncontrado();
    return dados;
  };

  const buscar = async (contaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(empresaAtendida)
      .where(and(eq(empresaAtendida.id, id), eq(empresaAtendida.contaId, contaId)));
    if (!linha) throw new EmpresaAtendidaNaoEncontrada();
    return linha;
  };

  const cadastrar = async (contaId: string, dados: Cadastro) => {
    const numero = limparCnpj(dados.cnpj);
    // A situação vem da fonte, não do corpo: o cliente não decide se um CNPJ baixado entra.
    const { situacaoCadastral } = await consultarCnpj(numero);
    if (situacaoCadastral === "baixada") throw new CnpjBaixado();
    // A trava serializa os cadastros da Conta: dois ao mesmo tempo não passam juntos do limite do Plano.
    const linha = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`empresas:${contaId}`}))`);
      const [existente] = await tx
        .select({ id: empresaAtendida.id })
        .from(empresaAtendida)
        .where(and(eq(empresaAtendida.contaId, contaId), eq(empresaAtendida.cnpj, numero)));
      if (existente) throw new EmpresaAtendidaJaCadastrada();
      await planos.exigirVagaParaEmpresa(contaId);
      const [nova] = await tx
        .insert(empresaAtendida)
        .values({
          id: randomUUID(),
          contaId,
          cnpj: numero,
          razaoSocial: dados.razaoSocial,
          nomeFantasia: dados.nomeFantasia,
          cnae: dados.cnae,
          municipio: dados.municipio,
          uf: dados.uf,
          regime: dados.regime,
          situacaoCadastral,
          buscaNome: normalizar(`${dados.razaoSocial} ${dados.nomeFantasia}`),
        })
        .returning();
      return nova as Linha;
    });
    return paraEmpresa(linha);
  };

  const obter = async (contaId: string, id: string) => paraEmpresa(await buscar(contaId, id));

  const listar = async (contaId: string, f: Filtro) => {
    const q = f.q ? normalizar(f.q) : "";
    const parteDoCnpj = f.q ? limparCnpj(f.q) : "";
    const onde = and(
      eq(empresaAtendida.contaId, contaId),
      f.situacao === "ativas" ? isNull(empresaAtendida.arquivadaEm) : undefined,
      f.situacao === "arquivadas" ? isNotNull(empresaAtendida.arquivadaEm) : undefined,
      f.regime ? eq(empresaAtendida.regime, f.regime) : undefined,
      q
        ? or(
            like(empresaAtendida.buscaNome, `%${escaparLike(q)}%`),
            parteDoCnpj.length >= 3
              ? like(empresaAtendida.cnpj, `%${escaparLike(parteDoCnpj)}%`)
              : undefined,
          )
        : undefined,
    );
    const ordem = {
      razao: [asc(empresaAtendida.razaoSocial)],
      regime: [asc(empresaAtendida.regime), asc(empresaAtendida.razaoSocial)],
      recentes: [desc(empresaAtendida.criadaEm)],
    }[f.ordem];
    const [linhas, [total]] = await Promise.all([
      db
        .select()
        .from(empresaAtendida)
        .where(onde)
        .orderBy(...ordem, asc(empresaAtendida.id))
        .limit(f.tamanhoPagina)
        .offset((f.pagina - 1) * f.tamanhoPagina),
      db.select({ total: count() }).from(empresaAtendida).where(onde),
    ]);
    const totalItens = total?.total ?? 0;
    return {
      empresas: linhas.map(paraEmpresa),
      paginacao: {
        pagina: f.pagina,
        tamanhoPagina: f.tamanhoPagina,
        totalItens,
        totalPaginas: Math.ceil(totalItens / f.tamanhoPagina),
      },
    };
  };

  // Editar os dados e arquivar/desarquivar. Arquivar e desarquivar não passam por `exigirVagaParaEmpresa`:
  // a empresa já conta no limite (Q12), e ler, editar e arquivar o que existe nunca é bloqueado (18).
  const editar = async (contaId: string, id: string, { arquivada, ...dados }: Edicao) => {
    const atual = await buscar(contaId, id);
    const arquivadaAgora = atual.arquivadaEm !== null;
    if (arquivadaAgora && arquivada !== false && Object.keys(dados).length > 0) {
      throw new EmpresaAtendidaArquivada();
    }
    const razaoSocial = dados.razaoSocial ?? atual.razaoSocial;
    const nomeFantasia = dados.nomeFantasia ?? atual.nomeFantasia;
    const [linha] = await db
      .update(empresaAtendida)
      .set({
        ...dados,
        buscaNome: normalizar(`${razaoSocial} ${nomeFantasia}`),
        ...(arquivada !== undefined && {
          arquivadaEm: arquivada ? (atual.arquivadaEm ?? new Date()) : null,
        }),
        atualizadaEm: new Date(),
      })
      .where(and(eq(empresaAtendida.id, id), eq(empresaAtendida.contaId, contaId)))
      .returning();
    return paraEmpresa(linha as Linha);
  };

  return { consultarCnpj, cadastrar, obter, listar, editar };
};

export type EmpresasAtendidas = ReturnType<typeof criarEmpresasAtendidas>;
