import { randomUUID } from "node:crypto";
import type {
  ComparacaoSimulacao,
  EntradaSimulacao,
  ListaSimulacoes,
  ResultadoSimulacao,
  Simulacao,
  SimulacoesQuery,
} from "@conferai/contratos";
import {
  calcularTributos,
  decimal,
  type EntradaCbsIbs,
  EntradaRecusada,
  formatarMoeda,
  type ResultadoTributos,
} from "@conferai/motor";
import { and, count, desc, eq, ne, or, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { Catalogo } from "../catalogo/index.ts";
import type { Classificacoes, DaClassificacao } from "../classificacao/index.ts";
import { EmpresaAtendidaArquivada, type EmpresasAtendidas } from "../empresas-atendidas/index.ts";
import { dataCivil } from "../periodo.ts";
import type { Planos } from "../planos/index.ts";
import type { Tabelas } from "../tabelas/servico.ts";
import { paraItemResultado } from "./converter.ts";
import {
  ItemDaSimulacaoRecusado,
  ItemSemClassificacao,
  SimulacaoNaoEncontrada,
  TabelasDoMotorIndisponiveis,
} from "./erros.ts";
import type { ContextoExportacao } from "./exportacao/contexto.ts";
import { simulacao as tabela } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Linha = typeof tabela.$inferSelect;
type ItemEntrada = EntradaSimulacao["itens"][number];
export type DependenciasSimulacao = {
  db: Db;
  catalogo: Pick<Catalogo, "obter">;
  classificacao: Pick<Classificacoes, "atuais" | "obter">;
  empresasAtendidas: Pick<EmpresasAtendidas, "obter">;
  tabelas: Pick<Tabelas, "resolverVersao" | "tabelasDoMotor">;
  planos: Pick<Planos, "registrarConsumo">;
  agora?: () => Date;
};

const estadoUi = (c: DaClassificacao): "confirmada" | "sugerida" | "a-revisar" =>
  c.estado === "confirmada" ? "confirmada" : c.estado === "a-revisar" ? "a-revisar" : "sugerida";

const baseDoItem = (valor: string, quantidade: string) =>
  formatarMoeda(decimal(valor).times(quantidade));

const mergeAliquotas = (operacao: EntradaSimulacao["aliquotasNominais"], item: ItemEntrada) =>
  ("aliquotasNominais" in item && item.aliquotasNominais) || operacao;

const motorEntrada = (
  data: string,
  cst: string,
  cClassTrib: string,
  baseCalculo: string,
  quantidade: string,
  ncm?: string,
  nbs?: string,
  extra: Partial<EntradaCbsIbs> = {},
): EntradaCbsIbs => ({
  data,
  cst,
  cClassTrib,
  baseCalculo,
  quantidade,
  ...(ncm ? { ncm } : {}),
  ...(nbs ? { nbs } : {}),
  ...extra,
});

const traduzirMotor = (indice: number, e: unknown): never => {
  if (e instanceof EntradaRecusada) {
    throw new ItemDaSimulacaoRecusado(e.status, e.code.toLowerCase(), e.message, [
      {
        codigo: e.code,
        titulo: e.message,
        caminho: `#/itens/${indice}`,
        detalhe: e.message,
      },
    ]);
  }
  throw e;
};

const somarTotais = (itens: ResultadoSimulacao["itens"]): ResultadoSimulacao["totais"] => {
  let base = decimal(0);
  let cbs = decimal(0);
  let ibsUf = decimal(0);
  let ibsMun = decimal(0);
  let ibs = decimal(0);
  let is = decimal(0);
  for (const i of itens) {
    base = base.plus(i.baseCalculo);
    cbs = cbs.plus(i.cbs.tributoDevido);
    ibsUf = ibsUf.plus(i.ibsEstadual.tributoDevido);
    ibsMun = ibsMun.plus(i.ibsMunicipal.tributoDevido);
    ibs = ibs.plus(i.ibs);
    if (i.impostoSeletivo) is = is.plus(i.impostoSeletivo);
  }
  const devido = cbs.plus(ibs).plus(is);
  return {
    baseCalculo: formatarMoeda(base),
    cbs: formatarMoeda(cbs),
    ibsEstadual: formatarMoeda(ibsUf),
    ibsMunicipal: formatarMoeda(ibsMun),
    ibs: formatarMoeda(ibs),
    impostoSeletivo: formatarMoeda(is),
    devido: formatarMoeda(devido),
  };
};

const diferencaValores = (antes: string, depois: string) => {
  const d = decimal(depois).minus(antes);
  return { antes, depois, diferenca: formatarMoeda(d) };
};

const paraSimulacao = (l: Linha): Simulacao => ({
  id: l.id,
  empresaId: l.empresaId,
  numero: l.numero,
  criadaEm: l.criadaEm.toISOString(),
  salva: true,
  simulacaoOriginalId: l.simulacaoOriginalId,
  entrada: l.entrada,
  resultado: l.resultado,
});

export const criarSimulacao = ({
  db,
  catalogo,
  classificacao,
  empresasAtendidas,
  tabelas,
  planos,
  agora = () => new Date(),
}: DependenciasSimulacao) => {
  const exigirEscrita = async (contaId: string, empresaId: string) => {
    if ((await empresasAtendidas.obter(contaId, empresaId)).arquivada)
      throw new EmpresaAtendidaArquivada();
  };

  const carregarMotor = async (entrada: EntradaSimulacao) => {
    const opcoes = entrada.versaoTabelasId
      ? { versaoId: entrada.versaoTabelasId }
      : { em: entrada.dataOperacao };
    const { versao, tabelas: tab } = await tabelas.tabelasDoMotor(opcoes);
    if (!tab?.classificacoes?.length) throw new TabelasDoMotorIndisponiveis();
    return { versao, tab };
  };

  const calcular = async (
    contaId: string,
    empresaId: string | null,
    entrada: EntradaSimulacao,
  ): Promise<ResultadoSimulacao> => {
    const { versao, tab } = await carregarMotor(entrada);
    const atuais = empresaId
      ? await classificacao.atuais(contaId, empresaId)
      : new Map<string, DaClassificacao>();

    const itensResultado: ResultadoSimulacao["itens"] = [];
    let algumaNaoConfirmada = false;

    for (const [indice, item] of entrada.itens.entries()) {
      if ("itemId" in item) {
        if (!empresaId) throw new ItemSemClassificacao();
        const dados = await catalogo.obter(contaId, empresaId, item.itemId);
        const atual = atuais.get(item.itemId);
        if (!atual) throw new ItemSemClassificacao();
        const classificacaoCompleta = await classificacao.obter(contaId, empresaId, item.itemId);
        const estado = estadoUi(atual);
        const naoConfirmada = estado !== "confirmada";
        if (naoConfirmada) algumaNaoConfirmada = true;
        const { ncmNbs, cst, cClassTrib } = atual.resumo.codigos;
        const ncm = dados.tipo === "mercadoria" ? ncmNbs : undefined;
        const nbs = dados.tipo === "servico" ? ncmNbs : undefined;
        const base = baseDoItem(item.valor, item.quantidade);
        const extra = mergeAliquotas(entrada.aliquotasNominais, item);
        const motorIn = motorEntrada(
          entrada.dataOperacao,
          cst,
          cClassTrib,
          base,
          item.quantidade,
          ncm,
          nbs,
          {
            unidade: item.unidade ?? dados.unidade,
            tpDoc: item.tpDoc,
            enteGovernamental: item.enteGovernamental,
            aliquotasNominais: extra,
            impostoSeletivo: item.impostoSeletivo,
            tributacaoRegular: item.tributacaoRegular,
          },
        );
        let motor: ResultadoTributos | null = null;
        try {
          motor = calcularTributos(motorIn, tab);
        } catch (e) {
          traduzirMotor(indice, e);
        }
        if (!motor) {
          throw new ItemDaSimulacaoRecusado(422, "calculo_sem_grupo", "Item sem grupo de IBS/CBS", [
            {
              codigo: "calculo_sem_grupo",
              titulo: "Item sem grupo de IBS/CBS",
              caminho: `#/itens/${indice}`,
              detalhe: "A situação tributária não gera grupo de IBS/CBS.",
            },
          ]);
        }
        itensResultado.push(
          paraItemResultado(indice, motor, {
            itemId: item.itemId,
            descricao: dados.descricao,
            ncm,
            nbs,
            cst,
            cClassTrib,
            quantidade: item.quantidade,
            valor: item.valor,
            baseCalculo: base,
            estadoClassificacao: estado,
            classificacaoNaoConfirmada: naoConfirmada,
            baseLegal: classificacaoCompleta.baseLegal,
          }),
        );
      } else {
        const ncm = item.ncm;
        const nbs = item.nbs;
        const base = baseDoItem(item.valor, item.quantidade);
        const extra = mergeAliquotas(entrada.aliquotasNominais, item);
        const motorIn = motorEntrada(
          entrada.dataOperacao,
          item.cst,
          item.cClassTrib,
          base,
          item.quantidade,
          ncm,
          nbs,
          {
            unidade: item.unidade,
            tpDoc: item.tpDoc,
            enteGovernamental: item.enteGovernamental,
            aliquotasNominais: extra,
            impostoSeletivo: item.impostoSeletivo,
            tributacaoRegular: item.tributacaoRegular,
          },
        );
        let motor: ResultadoTributos | null = null;
        try {
          motor = calcularTributos(motorIn, tab);
        } catch (e) {
          traduzirMotor(indice, e);
        }
        if (!motor) {
          throw new ItemDaSimulacaoRecusado(422, "calculo_sem_grupo", "Item sem grupo de IBS/CBS", [
            {
              codigo: "calculo_sem_grupo",
              titulo: "Item sem grupo de IBS/CBS",
              caminho: `#/itens/${indice}`,
              detalhe: "A situação tributária não gera grupo de IBS/CBS.",
            },
          ]);
        }
        itensResultado.push(
          paraItemResultado(indice, motor, {
            descricao: item.descricao,
            ncm,
            nbs,
            cst: item.cst,
            cClassTrib: item.cClassTrib,
            quantidade: item.quantidade,
            valor: item.valor,
            baseCalculo: base,
            estadoClassificacao: null,
            classificacaoNaoConfirmada: false,
            baseLegal: null,
          }),
        );
      }
    }

    const totais = somarTotais(itensResultado);
    return {
      itens: itensResultado,
      totais,
      classificacaoNaoConfirmada: algumaNaoConfirmada,
      versao,
    };
  };

  const proximoNumero = async (contaId: string, empresaId: string) => {
    const [linha] = await db
      .select({ max: sql<number>`coalesce(max(${tabela.numero}), 0)` })
      .from(tabela)
      .where(and(eq(tabela.contaId, contaId), eq(tabela.empresaId, empresaId)));
    return (linha?.max ?? 0) + 1;
  };

  const gravar = async (
    contaId: string,
    empresaId: string | null,
    entrada: EntradaSimulacao,
    resultado: ResultadoSimulacao,
    simulacaoOriginalId: string | null = null,
  ): Promise<Simulacao> => {
    const id = randomUUID();
    const numero = empresaId ? await proximoNumero(contaId, empresaId) : 1;
    const [linha] = await db
      .insert(tabela)
      .values({
        id,
        contaId,
        empresaId,
        numero,
        versaoId: resultado.versao.id,
        versaoRotulo: resultado.versao.rotulo,
        versaoData: resultado.versao.dataPublicacao,
        entrada,
        resultado,
        classificacaoNaoConfirmada: resultado.classificacaoNaoConfirmada,
        simulacaoOriginalId,
        criadaEm: agora(),
      })
      .returning();
    return paraSimulacao(linha as Linha);
  };

  const buscar = async (contaId: string, empresaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(tabela)
      .where(and(eq(tabela.contaId, contaId), eq(tabela.empresaId, empresaId), eq(tabela.id, id)));
    if (!linha) throw new SimulacaoNaoEncontrada();
    return paraSimulacao(linha);
  };

  const obterPorId = async (contaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(tabela)
      .where(and(eq(tabela.contaId, contaId), eq(tabela.id, id)));
    if (!linha) throw new SimulacaoNaoEncontrada();
    return linha;
  };

  const contextoExportacao = async (
    contaId: string,
    simulacaoId: string,
    nomeEscritorio: string,
  ): Promise<ContextoExportacao> => {
    const linha = await obterPorId(contaId, simulacaoId);
    if (!linha.empresaId) throw new SimulacaoNaoEncontrada();
    const empresa = await empresasAtendidas.obter(contaId, linha.empresaId);
    return {
      escritorio: { nome: nomeEscritorio, crc: null },
      empresa: {
        razaoSocial: empresa.razaoSocial,
        cnpj: empresa.cnpj,
        municipio: empresa.municipio,
        uf: empresa.uf,
      },
      simulacao: paraSimulacao(linha),
    };
  };

  // Resultado das Simulações avulsas recentes, para "Salvar na Empresa atendida" gravar o que o contador viu
  // sem calcular nem consumir o Plano de novo.
  // shortcut: na memória do processo, por 1 hora e até 1.000; reiniciar a API perde, e a web volta a
  // calcular (consumindo). Vira tabela se a API tiver mais de uma instância.
  const avulsasRecentes = new Map<
    string,
    { contaId: string; entrada: EntradaSimulacao; resultado: ResultadoSimulacao; em: number }
  >();
  const VALIDADE_DA_AVULSA_MS = 60 * 60 * 1000;
  const guardarAvulsa = (
    id: string,
    valor: Omit<Parameters<typeof avulsasRecentes.set>[1], "em">,
  ) => {
    const agoraMs = agora().getTime();
    for (const [k, v] of avulsasRecentes)
      if (agoraMs - v.em > VALIDADE_DA_AVULSA_MS || avulsasRecentes.size >= 1000)
        avulsasRecentes.delete(k);
      else break;
    avulsasRecentes.set(id, { ...valor, em: agoraMs });
  };

  return {
    async criar(contaId: string, empresaId: string, entrada: EntradaSimulacao) {
      await exigirEscrita(contaId, empresaId);
      await empresasAtendidas.obter(contaId, empresaId);
      await planos.registrarConsumo(contaId, "simulacao");
      const resultado = await calcular(contaId, empresaId, entrada);
      return gravar(contaId, empresaId, entrada, resultado);
    },

    async avulsa(contaId: string, entrada: EntradaSimulacao) {
      if (entrada.itens.some((i) => "itemId" in i)) {
        throw new ItemSemClassificacao();
      }
      await planos.registrarConsumo(contaId, "simulacao");
      const resultado = await calcular(contaId, null, entrada);
      const id = randomUUID();
      guardarAvulsa(id, { contaId, entrada, resultado });
      return {
        id,
        empresaId: null,
        numero: 0,
        criadaEm: agora().toISOString(),
        salva: false,
        simulacaoOriginalId: null,
        entrada,
        resultado,
      } satisfies Simulacao;
    },

    // Grava na Empresa atendida o resultado de uma Simulação avulsa recente, sem consumir o Plano: o cálculo
    // já foi contado na avulsa. Uma avulsa salva uma vez; expirada ou de outra Conta é "não encontrada".
    async salvarAvulsa(contaId: string, empresaId: string, avulsaId: string) {
      await exigirEscrita(contaId, empresaId);
      const guardada = avulsasRecentes.get(avulsaId);
      if (
        !guardada ||
        guardada.contaId !== contaId ||
        agora().getTime() - guardada.em > VALIDADE_DA_AVULSA_MS
      )
        throw new SimulacaoNaoEncontrada();
      avulsasRecentes.delete(avulsaId);
      return gravar(contaId, empresaId, guardada.entrada, guardada.resultado);
    },

    async listar(contaId: string, empresaId: string, f: SimulacoesQuery): Promise<ListaSimulacoes> {
      await empresasAtendidas.obter(contaId, empresaId);
      const daEmpresa = and(eq(tabela.contaId, contaId), eq(tabela.empresaId, empresaId));
      // shortcut: a busca por descrição não ignora acentos; vira `unaccent` se o contador reclamar.
      const termo = f.q?.replace(/[\\%_]/g, "\\$&");
      const onde = and(
        daEmpresa,
        f.desatualizadas
          ? ne(tabela.versaoId, sql`(select id from tabelas.versao where vigente limit 1)`)
          : undefined,
        termo
          ? or(
              /^\d{1,9}$/.test(termo) ? eq(tabela.numero, Number(termo)) : undefined,
              sql`exists (select 1 from jsonb_array_elements(${tabela.resultado}->'itens') i where i->>'descricao' ilike ${`%${termo}%`})`,
            )
          : undefined,
      );
      const [linhas, [total], [salvas]] = await Promise.all([
        db
          .select()
          .from(tabela)
          .where(onde)
          .orderBy(desc(tabela.numero))
          .limit(f.tamanhoPagina)
          .offset((f.pagina - 1) * f.tamanhoPagina),
        db.select({ total: count() }).from(tabela).where(onde),
        db.select({ total: count() }).from(tabela).where(daEmpresa),
      ]);
      const totalItens = total?.total ?? 0;
      return {
        totalSalvas: salvas?.total ?? 0,
        simulacoes: linhas.map((l) => ({
          id: l.id,
          numero: l.numero,
          criadaEm: l.criadaEm.toISOString(),
          dataOperacao: l.entrada.dataOperacao,
          uf: l.entrada.uf,
          totalItens: l.entrada.itens.length,
          versao: l.resultado.versao,
          classificacaoNaoConfirmada: l.classificacaoNaoConfirmada,
          totais: l.resultado.totais,
        })),
        paginacao: {
          pagina: f.pagina,
          tamanhoPagina: f.tamanhoPagina,
          totalItens,
          totalPaginas: Math.ceil(totalItens / f.tamanhoPagina),
        },
      };
    },

    obter: buscar,
    obterPorId,
    contextoExportacao,

    async refazer(contaId: string, empresaId: string, id: string): Promise<ComparacaoSimulacao> {
      await exigirEscrita(contaId, empresaId);
      const original = await buscar(contaId, empresaId, id);
      await planos.registrarConsumo(contaId, "simulacao");
      const entrada: EntradaSimulacao = {
        ...original.entrada,
        versaoTabelasId: undefined,
        dataOperacao: dataCivil(agora()),
      };
      const resultado = await calcular(contaId, empresaId, entrada);
      const refeita = await gravar(contaId, empresaId, entrada, resultado, original.id);
      const itens = original.resultado.itens.map((o, i) => {
        const n = refeita.resultado.itens[i];
        return {
          indice: i,
          itemId: o.itemId,
          cbs: diferencaValores(o.cbs.tributoDevido, n?.cbs.tributoDevido ?? "0.00"),
          ibs: diferencaValores(o.ibs, n?.ibs ?? "0.00"),
          impostoSeletivo: diferencaValores(
            o.impostoSeletivo ?? "0.00",
            n?.impostoSeletivo ?? "0.00",
          ),
        };
      });
      return {
        original,
        refeita,
        itens,
        totais: {
          cbs: diferencaValores(original.resultado.totais.cbs, refeita.resultado.totais.cbs),
          ibs: diferencaValores(original.resultado.totais.ibs, refeita.resultado.totais.ibs),
          impostoSeletivo: diferencaValores(
            original.resultado.totais.impostoSeletivo,
            refeita.resultado.totais.impostoSeletivo,
          ),
          devido: diferencaValores(
            original.resultado.totais.devido,
            refeita.resultado.totais.devido,
          ),
        },
      };
    },
  };
};

export type Simulacoes = ReturnType<typeof criarSimulacao>;
