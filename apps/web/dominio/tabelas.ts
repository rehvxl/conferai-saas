// Tabelas oficiais e suas Versões, lidas da API real (módulo `tabelas`). Devolve o formato que as telas
// de `componentes/telas/tabelas*.tsx` já consomem; o que a API ainda não tem (alíquotas e
// fundamentação legal como tabelas) continua na `fonte` ilustrativa.
import { api, type Consulta, ErroDaApi } from "./api";
import { consultarTabela as consultarIlustrativa, type Pagina, TAMANHO_DA_PAGINA } from "./fonte";
import { dataCivilDe, formatarData, formatarPercentual } from "./formatar";
import type {
  CodigoDaTabela,
  MudancaDeCodigo,
  MudancaNoHistorico,
  NomeTabela,
  VersaoListada,
} from "./tipos";

export type TabelaComApi = "ncm" | "nbs" | "cst" | "cclasstrib";

export const temApi = (t: NomeTabela): t is TabelaComApi =>
  t === "ncm" || t === "nbs" || t === "cst" || t === "cclasstrib";

// O CST repete código com vigências diferentes e a API não tem detalhe dele.
export const temDetalhe = (t: NomeTabela) => t !== "cst";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

// Parâmetro inválido da URL é ignorado, nunca erro de página (arquitetura de informação, 5.1).
export const versaoDaUrl = (v?: string) => (v && UUID.test(v) ? v : undefined);
export const dataDaUrl = (d?: string) =>
  d && DATA.test(d) && !Number.isNaN(Date.parse(d)) ? d : undefined;

export const hoje = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format();

// Falha de consulta vira estado de erro na tela, nunca página quebrada; o motivo vai para o log.
export type Tentativa<T> = { ok: true; valor: T } | { ok: false };
export const tentar = async <T>(f: () => Promise<T>): Promise<Tentativa<T>> => {
  try {
    return { ok: true, valor: await f() };
  } catch (e) {
    console.error("consulta às tabelas falhou", e);
    return { ok: false };
  }
};

// ---- Versões -----------------------------------------------------------------------------------

export const deResumo = (v: {
  id: string;
  rotulo: string;
  dataPublicacao: string;
  vigente: boolean;
  codigoReceita: string;
}): VersaoListada => ({
  id: v.id,
  rotulo: v.rotulo,
  data: formatarData(v.dataPublicacao),
  dataIso: v.dataPublicacao,
  vigente: v.vigente,
  codigoReceita: v.codigoReceita,
});

export const listarVersoes = async (): Promise<VersaoListada[]> =>
  (await api.versoes()).versoes.toSorted((a, b) => b.sequencia - a.sequencia).map(deResumo);

// Versão vigente numa data civil, pela regra da API; `null` antes da primeira Versão (D4).
export const resolverVersaoEm = async (em: string): Promise<VersaoListada | null> => {
  try {
    return deResumo((await api.ncm({ em, tamanhoPagina: 1 })).versao);
  } catch (e) {
    if (e instanceof ErroDaApi && e.codigo === "versao_tabelas_inexistente_para_data") return null;
    throw e;
  }
};

export const versaoVigenteDe = (versoes: VersaoListada[]) =>
  versoes.find((v) => v.vigente) ?? versoes[0];

// Estado da sincronização como a faixa do padrão 7.7 precisa: se avisa e desde quando (data civil de Brasília).
// O critério de "tempo demais sem sincronizar" é da API (`estado-sincronizacao.ts`).
export type Sincronizacao = { desatualizada: boolean; desde: string };

export const estadoDaSincronizacao = async (): Promise<Sincronizacao> => {
  const e = await api.sincronizacao();
  return {
    desatualizada: e.desatualizada,
    desde: e.ultimaSincronizacaoEm
      ? formatarData(dataCivilDe(e.ultimaSincronizacaoEm))
      : "sem registro",
  };
};

// ---- Consulta ----------------------------------------------------------------------------------

const semMarcacao = (t: string) => t.replace(/<[^>]*>/g, "");
const fimDaVigencia = (f: string | null) => (f === null || f.startsWith("9999") ? undefined : f);

// "0101.21" e "0101 21" procuram pelos dígitos, que é como a API guarda o código.
export const tratarBusca = (q?: string) => {
  const t = q?.trim();
  if (!t) return undefined;
  return /^[\d.\s-]+$/.test(t) ? t.replace(/\D/g, "") || undefined : t;
};

type Vigencia = { inicioVigencia: string; fimVigencia: string | null };
const linha = (
  tabela: TabelaComApi,
  i: { codigo: string; descricao: string; vigencia: Vigencia },
): CodigoDaTabela => ({
  tabela,
  codigo: i.codigo,
  descricao: semMarcacao(i.descricao),
  vigenteDesde: i.vigencia.inicioVigencia,
  vigenteAte: fimDaVigencia(i.vigencia.fimVigencia),
  regras: [],
  versoesEmQueMuda: [],
});

// Versão pedida que não existe é ignorada e vale a vigente (5.1, regra 3).
const ignorandoVersaoInexistente = async <T>(
  c: Consulta,
  f: (c: Consulta) => Promise<T>,
): Promise<T> => {
  try {
    return await f(c);
  } catch (e) {
    if (e instanceof ErroDaApi && e.codigo === "versao_tabelas_nao_encontrada" && c.versaoId) {
      return f({ ...c, versaoId: undefined });
    }
    throw e;
  }
};

export type Consultada = { versao: VersaoListada; pagina: Pagina<CodigoDaTabela> };

const paginado = (
  versao: Parameters<typeof deResumo>[0],
  p: { pagina: number; totalItens: number; totalPaginas: number },
  linhas: CodigoDaTabela[],
): Consultada => ({
  versao: deResumo(versao),
  pagina: {
    linhas,
    total: p.totalItens,
    pagina: p.pagina,
    paginas: Math.max(1, p.totalPaginas),
  },
});

export const consultarTabela = async (
  tabela: TabelaComApi,
  f: { q?: string; pagina?: number; versaoId?: string; em?: string },
): Promise<Consultada> => {
  const c: Consulta = {
    busca: tratarBusca(f.q),
    pagina: f.pagina,
    tamanhoPagina: TAMANHO_DA_PAGINA,
    versaoId: f.versaoId,
    em: f.em,
  };
  return ignorandoVersaoInexistente(c, async (c) => {
    switch (tabela) {
      case "ncm": {
        const r = await api.ncm(c);
        return paginado(
          r.versao,
          r.paginacao,
          r.itens.map((i) => linha("ncm", i)),
        );
      }
      case "nbs": {
        const r = await api.nbs(c);
        return paginado(
          r.versao,
          r.paginacao,
          r.itens.map((i) => linha("nbs", i)),
        );
      }
      case "cst": {
        const r = await api.cst(c);
        return paginado(
          r.versao,
          r.paginacao,
          r.itens.map((i) => linha("cst", i)),
        );
      }
      case "cclasstrib": {
        const r = await api.cClassTrib(c);
        return paginado(
          r.versao,
          r.paginacao,
          r.itens.map((i) => linha("cclasstrib", i)),
        );
      }
    }
  });
};

// Tabelas sem API: dados ilustrativos, marcados na tela. A Versão é a real, para o seletor funcionar.
export const consultarIlustrativaNaVersao = async (
  tabela: NomeTabela,
  f: { q?: string; pagina?: number },
  versao: VersaoListada,
): Promise<Consultada> => ({ versao, pagina: await consultarIlustrativa(tabela, f) });

const rotuloTributo = {
  cbs: "CBS",
  ibs_estadual: "IBS estadual",
  ibs_municipal: "IBS municipal",
} as const;

const classificacao = (c: {
  codigo: string;
  descricao: string;
  situacaoCodigo: string;
  fundamentacaoLegal: string;
  vigencia: Vigencia;
}) => ({
  codigo: c.codigo,
  descricao: semMarcacao(c.descricao),
  situacaoCodigo: c.situacaoCodigo,
  fundamentacaoLegal: c.fundamentacaoLegal,
  vigenteDesde: c.vigencia.inicioVigencia,
});

// `null` quando o código não existe na Versão (404 `codigo_tabela_nao_encontrado`).
export const obterCodigo = async (
  tabela: Exclude<TabelaComApi, "cst">,
  codigo: string,
  f: { versaoId?: string; em?: string },
): Promise<{ versao: VersaoListada; codigo: CodigoDaTabela } | null> => {
  try {
    return await ignorandoVersaoInexistente({ versaoId: f.versaoId, em: f.em }, async (c) => {
      if (tabela === "cclasstrib") {
        const r = await api.cClassTribDetalhe(codigo, c);
        return {
          versao: deResumo(r.versao),
          codigo: {
            ...linha("cclasstrib", r),
            fundamentacaoLegal: r.fundamentacaoLegal,
            regras: [
              { rotulo: "CST", valor: `${r.situacaoCodigo}, ${semMarcacao(r.situacaoDescricao)}` },
              { rotulo: "Tipo de alíquota", valor: r.tipoAliquota },
              ...r.aliquotas.map((a) => ({
                rotulo: `${rotuloTributo[a.tributo]}, desde ${formatarData(a.vigencia.inicioVigencia)}`,
                valor: a.valor === null ? "Sem alíquota publicada" : formatarPercentual(a.valor),
              })),
            ],
          },
        };
      }
      const r =
        tabela === "ncm" ? await api.ncmDetalhe(codigo, c) : await api.nbsDetalhe(codigo, c);
      const lc116: string | null = "lc116" in r ? (r.lc116 as string | null) : null;
      return {
        versao: deResumo(r.versao),
        codigo: {
          ...linha(tabela, r),
          regras: lc116 ? [{ rotulo: "Item da LC 116/2003", valor: lc116 }] : [],
          classificacoes: r.classificacoes.map(classificacao),
        },
      };
    });
  } catch (e) {
    if (e instanceof ErroDaApi && e.codigo === "codigo_tabela_nao_encontrado") return null;
    throw e;
  }
};

// ---- Índice (T1) -------------------------------------------------------------------------------

// Total de códigos de cada tabela com API, pela paginação da própria consulta (uma linha por página).
export const totaisDasTabelas = async (versaoId: string): Promise<Record<TabelaComApi, number>> => {
  const c: Consulta = { tamanhoPagina: 1, versaoId };
  const [ncm, nbs, cst, cclasstrib] = await Promise.all([
    api.ncm(c),
    api.nbs(c),
    api.cst(c),
    api.cClassTrib(c),
  ]);
  return {
    ncm: ncm.paginacao.totalItens,
    nbs: nbs.paginacao.totalItens,
    cst: cst.paginacao.totalItens,
    cclasstrib: cclasstrib.paginacao.totalItens,
  };
};

// ---- Histórico de um código (T3) ---------------------------------------------------------------

// Versões em que o código muda, da mais nova para a mais antiga. Só NCM, NBS e cClassTrib têm detalhe.
export const historicoDoCodigo = async (
  tabela: Exclude<TabelaComApi, "cst">,
  codigo: string,
): Promise<MudancaNoHistorico[]> => {
  try {
    const r = await api.historicoDoCodigo(
      tabela === "cclasstrib" ? "c-class-trib" : tabela,
      codigo,
    );
    return r.mudancas.map((m) => ({
      versao: deResumo(m.versao),
      versaoAnteriorId: m.versaoAnterior.id,
      tipo: m.tipo,
      campos: semMarcacaoNosCampos(m.campos),
    }));
  } catch (e) {
    // Código que nenhuma Versão tem: quem mostra o "não encontrado" é o detalhe.
    if (e instanceof ErroDaApi && e.codigo === "codigo_tabela_nao_encontrado") return [];
    throw e;
  }
};

// ---- Comparar duas Versões (T5) ----------------------------------------------------------------

type Campos = { rotulo: string; antes: string | null; depois: string | null }[];

// As descrições da Receita trazem marcação (`<i>`); a tela mostra só o texto.
const semMarcacaoNosCampos = (campos: Campos): Campos =>
  campos.map((c) => ({
    ...c,
    antes: c.antes && semMarcacao(c.antes),
    depois: c.depois && semMarcacao(c.depois),
  }));

const textoDosCampos = (campos: Campos, lado: "antes" | "depois") =>
  campos
    .filter((c) => c[lado] !== null)
    .map((c) => `${c.rotulo}: ${c[lado]}`)
    .join("; ");

export type Comparacao = {
  de: VersaoListada;
  para: VersaoListada;
  mudancas: MudancaDeCodigo[];
  totais: { acrescentados: number; removidos: number; alterados: number };
  // Tabelas com mais mudanças do que as listadas; os totais são completos.
  truncadas: NomeTabela[];
};

export const compararVersoes = async (deId: string, paraId: string): Promise<Comparacao> => {
  const r = await api.diferencas(deId, paraId);
  return {
    de: deResumo(r.de),
    para: deResumo(r.para),
    totais: r.totais,
    truncadas: r.tabelas.filter((t) => t.truncado).map((t) => t.tabela),
    mudancas: r.tabelas.flatMap((t) =>
      t.mudancas.map(
        (m): MudancaDeCodigo => ({
          tabela: t.tabela,
          codigo: m.codigo,
          tipo: m.tipo,
          antes:
            m.tipo === "removido"
              ? semMarcacao(m.descricao)
              : m.tipo === "alterado"
                ? semMarcacao(textoDosCampos(m.campos, "antes"))
                : undefined,
          depois:
            m.tipo === "acrescentado"
              ? semMarcacao(m.descricao)
              : m.tipo === "alterado"
                ? semMarcacao(textoDosCampos(m.campos, "depois"))
                : undefined,
        }),
      ),
    ),
  };
};
