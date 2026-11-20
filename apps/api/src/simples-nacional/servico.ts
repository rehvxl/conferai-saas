import type { SimulacaoSimplesEntrada } from "@conferai/contratos";
import {
  AVISO_PGDAS_D,
  buscarAtividade,
  calcularSimples,
  consultarClassificacao,
  EntradaRecusada,
  listarAtividades,
  OperacaoSimplesRecusada,
  type TabelasSimples,
} from "@conferai/motor";
import { dataCivil } from "../periodo.ts";
import type { Tabelas } from "../tabelas/servico.ts";
import {
  AtividadeSimplesNaoEncontrada,
  ClassificacaoSimplesNaoEncontrada,
  ConsultaSimplesRecusada,
  SimulacaoSimplesRecusada,
  TabelasDoSimplesIndisponiveis,
} from "./erros.ts";

type Versao = { versaoId?: string; em?: string; data?: string };

// Quanto o motor recusa (entrada inválida) vira erro de domínio com a mensagem da Receita; o resto é 500.
const traduzir = <T>(f: () => T): T => {
  try {
    return f();
  } catch (e) {
    if (e instanceof OperacaoSimplesRecusada) {
      throw new SimulacaoSimplesRecusada(
        e.erros.map((r) => ({
          codigo: r.code,
          titulo: r.title,
          caminho: r.pointer,
          detalhe: r.detail,
        })),
      );
    }
    if (e instanceof EntradaRecusada)
      throw new ConsultaSimplesRecusada(e.code.toLowerCase(), e.message);
    throw e;
  }
};

// O aviso do PGDAS-D vai em toda resposta, inclusive nas consultas: a tela nunca mostra Simples sem ele.
const pgdasD = { aliquotaEfetivaCoberta: false, aviso: AVISO_PGDAS_D } as const;

export const criarSimplesNacional = ({
  tabelas,
  agora,
}: {
  tabelas: Tabelas;
  agora?: () => Date;
}) => {
  const carregar = async (v: Versao) => {
    const { versao, tabelas: simples } = await tabelas.tabelasDoSimples(v);
    if (!simples) throw new TabelasDoSimplesIndisponiveis();
    // Vigência: `data`, senão `em`, senão hoje. As vigências do Simples na reforma começam em 2027.
    return { versao, simples, data: v.data ?? v.em ?? dataCivil(agora?.() ?? new Date()) };
  };
  const consulta = async <T>(v: Versao, f: (data: string, s: TabelasSimples) => T) => {
    const { versao, simples, data } = await carregar(v);
    return { versao, data, pgdasD, resultado: traduzir(() => f(data, simples)) };
  };

  return {
    async atividades(v: Versao, f: { anexos?: string; tpDoc?: string; cClassTrib?: string }) {
      const { resultado, ...resto } = await consulta(v, (data, s) =>
        listarAtividades(
          data,
          {
            anexos: f.anexos === undefined ? null : [f.anexos],
            tpDoc: f.tpDoc,
            cClassTrib: f.cClassTrib,
          },
          s,
        ),
      );
      return { ...resto, atividades: resultado };
    },

    async atividade(codigo: string, v: Versao, f: { tpDoc?: string; cClassTrib?: string }) {
      const { resultado, ...resto } = await consulta(v, (data, s) =>
        buscarAtividade(codigo, data, f, s),
      );
      if (!resultado) throw new AtividadeSimplesNaoEncontrada();
      return { ...resto, atividade: resultado };
    },

    async classificacao(
      codigo: string,
      v: Versao,
      f: { tpDoc?: number; vocabulario?: "CRT" | "NFSE" },
    ) {
      const { resultado, ...resto } = await consulta(v, (data, s) =>
        consultarClassificacao(codigo, data, f, s),
      );
      if (!resultado) throw new ClassificacaoSimplesNaoEncontrada();
      const { tipoReceitaBruta: t, ...c } = resultado;
      return {
        ...resto,
        classificacao: {
          ...c,
          tipoReceitaBruta: t && {
            codigo: t.codigo,
            descricao: t.descricao,
            compoeReceita: t.compoeReceita,
            impostoSeletivoCompoeReceita: t.impostoSeletivoCompoeReceita,
            fatorReceita: t.fatorReceita,
            pendenteSuspenso: t.pendenteSuspenso,
            exigeAliquota: t.exigeAliquota,
            vedadoNaoTributavel: t.vedadoNaoTributavel,
            vocabulario: t.vocabulario,
          },
        },
      };
    },

    async simular(entrada: SimulacaoSimplesEntrada, v: Pick<Versao, "versaoId" | "em">) {
      const { versao, simples } = await carregar(v);
      return { versao, ...traduzir(() => calcularSimples(entrada, simples)) };
    },
  };
};

export type SimplesNacional = ReturnType<typeof criarSimplesNacional>;
