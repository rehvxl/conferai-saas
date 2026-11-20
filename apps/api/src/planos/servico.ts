import type { PlanoDaConta, PlanoId, RecursoMedido } from "@conferai/contratos";
import { and, desc, eq, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { Contas } from "../contas/index.ts";
import { chaveDoRecurso, LIMITES, medir } from "./definicao.ts";
import {
  ContaJaTemPlanoConcedido,
  ContaNaoEncontrada,
  ContaSemPlanoConcedido,
  FimDaConcessaoNoPassado,
  LimiteDoPlanoAtingido,
} from "./erros.ts";
import { dataCivil, inicioDoMes, renovacaoDoMes } from "./periodo.ts";
import { consumo, eventoDeConcessao } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Executor = Pick<Db, "select" | "insert" | "execute">;

export type DependenciasPlanos = {
  db: Db;
  contas: Pick<Contas, "listarContas" | "buscarConta" | "emailsDe">;
  // Empresas atendidas da Conta, arquivadas inclusive (Q12). O módulo `empresasAtendidas` entra aqui quando
  // existir; planos não lê a tabela dele.
  contarEmpresas: (contaId: string) => Promise<number>;
  agora?: () => Date;
};

type Concessao = typeof eventoDeConcessao.$inferSelect;

// Interface pública do módulo. Os módulos de Empresas atendidas, Classificação e Simulação chamam
// `exigirVagaParaEmpresa` e `registrarConsumo` no ponto de uso, antes de criar o recurso.
export const criarPlanos = ({
  db,
  contas,
  contarEmpresas,
  agora = () => new Date(),
}: DependenciasPlanos) => {
  // Evento mais recente da Conta: se é uma concessão ainda dentro do prazo, a Conta é de teste.
  const concessaoAtiva = async (ex: Executor, contaId: string) => {
    const [ultimo] = await ex
      .select()
      .from(eventoDeConcessao)
      .where(eq(eventoDeConcessao.contaId, contaId))
      .orderBy(desc(eventoDeConcessao.id))
      .limit(1);
    const vencida = ultimo?.fimEm != null && ultimo.fimEm < dataCivil(agora());
    return ultimo?.acao === "concedida" && !vencida ? ultimo : null;
  };

  // Hoje só a concessão muda o Plano; o #26 acrescenta a Assinatura aqui (origem "assinatura").
  const planoDaConta = async (contaId: string, ex: Executor = db) => {
    const concessao = await concessaoAtiva(ex, contaId);
    return concessao
      ? { plano: concessao.plano as PlanoId, origem: "teste" as const, concessao }
      : { plano: "gratuito" as const, origem: "nenhuma" as const, concessao: null };
  };

  const usadasNoMes = async (contaId: string, recurso: RecursoMedido) => {
    const [linha] = await db
      .select({ usadas: consumo.usadas })
      .from(consumo)
      .where(
        and(
          eq(consumo.contaId, contaId),
          eq(consumo.periodo, inicioDoMes(agora())),
          eq(consumo.recurso, recurso),
        ),
      );
    return linha?.usadas ?? 0;
  };

  const planoEUso = async (contaId: string): Promise<PlanoDaConta> => {
    const { plano, origem, concessao } = await planoDaConta(contaId);
    const limites = LIMITES[plano];
    const [classificadas, simuladas, empresas] = await Promise.all([
      usadasNoMes(contaId, "classificacao"),
      usadasNoMes(contaId, "simulacao"),
      contarEmpresas(contaId),
    ]);
    return {
      plano,
      origem,
      concessao: concessao && {
        concedidaEm: concessao.em.toISOString(),
        fimEm: concessao.fimEm,
        motivo: concessao.motivo,
      },
      uso: {
        empresas: medir(empresas, limites.empresas),
        classificacoes: medir(classificadas, limites.classificacoes),
        simulacoes: medir(simuladas, limites.simulacoes),
        renovaEm: renovacaoDoMes(agora()),
      },
    };
  };

  // Bloqueio no ponto de uso (7.4): ler, editar e exportar o que já existe nunca passa por aqui (18).
  const exigirVagaParaEmpresa = async (contaId: string) => {
    const { plano } = await planoDaConta(contaId);
    const limite = LIMITES[plano].empresas;
    if (limite === null) return;
    const usadas = await contarEmpresas(contaId);
    if (usadas >= limite)
      throw new LimiteDoPlanoAtingido("empresa_atendida", plano, limite, usadas);
  };

  // Só confere, sem consumir: para quem registra o consumo depois (ex.: Classificação concluída).
  const verificar = async (contaId: string, recurso: RecursoMedido, quantidade = 1) => {
    const { plano } = await planoDaConta(contaId);
    const limite = LIMITES[plano][chaveDoRecurso[recurso]];
    if (limite === null) return;
    const usadas = await usadasNoMes(contaId, recurso);
    if (usadas + quantidade > limite)
      throw new LimiteDoPlanoAtingido(recurso, plano, limite, usadas);
  };

  // Confere e registra numa só instrução: duas requisições ao mesmo tempo nunca passam do limite.
  const registrarConsumo = async (contaId: string, recurso: RecursoMedido, quantidade = 1) => {
    if (!Number.isInteger(quantidade) || quantidade < 1)
      throw new RangeError("quantidade inválida");
    const { plano } = await planoDaConta(contaId);
    const limite = LIMITES[plano][chaveDoRecurso[recurso]];
    if (limite !== null && quantidade > limite) {
      throw new LimiteDoPlanoAtingido(recurso, plano, limite, await usadasNoMes(contaId, recurso));
    }
    const [linha] = await db
      .insert(consumo)
      .values({ contaId, periodo: inicioDoMes(agora()), recurso, usadas: quantidade })
      .onConflictDoUpdate({
        target: [consumo.contaId, consumo.periodo, consumo.recurso],
        set: { usadas: sql`${consumo.usadas} + ${quantidade}` },
        setWhere: limite === null ? undefined : sql`${consumo.usadas} + ${quantidade} <= ${limite}`,
      })
      .returning({ usadas: consumo.usadas });
    if (!linha) {
      throw new LimiteDoPlanoAtingido(
        recurso,
        plano,
        limite as number,
        await usadasNoMes(contaId, recurso),
      );
    }
    return medir(linha.usadas, limite);
  };

  // ---- Administração (AD1) ---------------------------------------------------------------------

  // Contas de teste em vigor. shortcut: lista inteira em memória; vira consulta paginada quando houver
  // centenas de Contas de teste.
  const idsDeContasDeTeste = async () => {
    const linhas = await db.execute<{ conta_id: string }>(sql`
      select conta_id from (
        select distinct on (conta_id) conta_id, acao, fim_em
        from planos.evento_de_concessao order by conta_id, id desc
      ) ultimo
      where acao = 'concedida' and (fim_em is null or fim_em >= ${dataCivil(agora())}::date)`);
    return linhas.map((l) => l.conta_id);
  };

  const listarContasDoAdmin = async (filtro: {
    q?: string;
    plano?: PlanoId;
    origem?: "teste" | "assinatura";
    pagina: number;
    tamanhoPagina: number;
  }) => {
    const teste = await idsDeContasDeTeste();
    // Só há Conta Pro por concessão até o #26 trazer a Assinatura.
    const { somente, exceto } = (() => {
      if (
        filtro.origem === "assinatura" ||
        (filtro.origem === "teste" && filtro.plano === "gratuito")
      )
        return { somente: [] as string[] };
      if (filtro.origem === "teste" || filtro.plano === "pro") return { somente: teste };
      if (filtro.plano === "gratuito") return { exceto: teste };
      return {};
    })();
    const { linhas, total } = await contas.listarContas({
      busca: filtro.q,
      somente,
      exceto,
      limite: filtro.tamanhoPagina,
      deslocamento: (filtro.pagina - 1) * filtro.tamanhoPagina,
    });
    const deTeste = new Set(teste);
    return {
      linhas: linhas.map((l) => linhaDoAdmin(l, deTeste.has(l.id))),
      pagina: filtro.pagina,
      tamanhoPagina: filtro.tamanhoPagina,
      totalItens: total,
      totalPaginas: Math.ceil(total / filtro.tamanhoPagina),
    };
  };

  const linhaDoAdmin = (l: { id: string; email: string; criadaEm: Date }, deTeste: boolean) => ({
    id: l.id,
    email: l.email,
    criadaEm: l.criadaEm.toISOString(),
    ...(deTeste
      ? { plano: "pro" as const, origem: "teste" as const }
      : { plano: "gratuito" as const, origem: "nenhuma" as const }),
  });

  // Serializa concessões da mesma Conta: duas ao mesmo tempo não criam duas ativas.
  const comTrava = <T>(contaId: string, fn: (tx: Executor) => Promise<T>) =>
    db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`planos:${contaId}`}))`);
      return fn(tx);
    });

  const conceder = async (
    porContaId: string,
    contaId: string,
    { plano, motivo, fimEm }: { plano: "pro"; motivo: string; fimEm?: string },
  ) => {
    const alvo = await contas.buscarConta(contaId);
    if (!alvo) throw new ContaNaoEncontrada();
    if (fimEm && fimEm < dataCivil(agora())) throw new FimDaConcessaoNoPassado();
    await comTrava(contaId, async (tx) => {
      if (await concessaoAtiva(tx, contaId)) throw new ContaJaTemPlanoConcedido();
      await tx.insert(eventoDeConcessao).values({
        contaId,
        acao: "concedida",
        plano,
        motivo,
        fimEm: fimEm ?? null,
        em: agora(),
        porContaId,
      });
    });
    return linhaDoAdmin(alvo, true);
  };

  const revogar = async (porContaId: string, contaId: string, motivo: string) => {
    const alvo = await contas.buscarConta(contaId);
    if (!alvo) throw new ContaNaoEncontrada();
    await comTrava(contaId, async (tx) => {
      const ativa = await concessaoAtiva(tx, contaId);
      if (!ativa) throw new ContaSemPlanoConcedido();
      await tx.insert(eventoDeConcessao).values({
        contaId,
        acao: "revogada",
        plano: ativa.plano,
        motivo,
        em: agora(),
        porContaId,
      });
    });
    return linhaDoAdmin(alvo, false);
  };

  // shortcut: só os 50 mais recentes, sem paginação; paginar quando o histórico passar disso.
  const historicoDeConcessoes = async (limite = 50) => {
    const eventos: Concessao[] = await db
      .select()
      .from(eventoDeConcessao)
      .orderBy(desc(eventoDeConcessao.id))
      .limit(limite);
    const emails = await contas.emailsDe([
      ...new Set(eventos.flatMap((e) => [e.contaId, e.porContaId])),
    ]);
    return eventos.map((e) => ({
      em: e.em.toISOString(),
      contaId: e.contaId,
      contaEmail: emails.get(e.contaId) ?? null,
      acao: e.acao,
      plano: e.plano as PlanoId,
      motivo: e.motivo,
      fimEm: e.fimEm,
      por: emails.get(e.porContaId) ?? null,
    }));
  };

  return {
    planoEUso,
    exigirVagaParaEmpresa,
    verificar,
    registrarConsumo,
    listarContasDoAdmin,
    conceder,
    revogar,
    historicoDeConcessoes,
  };
};

export type Planos = ReturnType<typeof criarPlanos>;
