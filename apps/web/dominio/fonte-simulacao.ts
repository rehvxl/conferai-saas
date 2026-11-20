// Leituras integradas à API das Simulações (S1 a S5), só no servidor: dependem da sessão da requisição.
// Cada função devolve o formato que as telas já consumiam dos protótipos. Fora de `fonte.ts` pelo mesmo
// motivo de `fonte-api.ts`.
import type { ListaSimulacoes, Simulacao as SimulacaoDaApi } from "@conferai/contratos";
import { api } from "./api";
import { listarItensDaApi, paraBaseLegal } from "./fonte-api";
import {
  dataCivilDe,
  formatarCodigo,
  formatarData,
  formatarDecimal,
  formatarPercentual,
} from "./formatar";
import type { EtapaCalculo, Item, ItemSimulado, ResumoDeSimulacao, Simulacao } from "./tipos";

type ResultadoItemSimulacao = SimulacaoDaApi["resultado"]["itens"][number];
type MemoriaTributoItem = ResultadoItemSimulacao["memoriaCalculo"]["cbs"];

const moeda = formatarDecimal;
const pct = formatarPercentual;

const rotuloDoPasso: Record<string, string> = {
  aliquota: "alíquota",
  aliquotaEfetiva: "alíquota efetiva",
  baseCalculo: "base de cálculo",
  tributoCalculado: "tributo calculado",
  percentualDiferimento: "percentual de diferimento",
  valorDiferimento: "valor do diferimento",
  tributoDevido: "tributo devido",
};

// A memória de um tributo em etapas: o que o motor usou (base, alíquota, redução, diferimento) e, em cada
// etapa, a fórmula do tratamento que ele rodou.
const etapasDoTributo = (nome: string, m: MemoriaTributoItem): EtapaCalculo[] => {
  const formula = (passo: string) => m.passos.find((p) => p.passo === passo)?.expressao;
  const efetiva = m.aliquotaEfetiva ?? m.aliquota;
  return [
    {
      etapa: `${nome}, base de cálculo`,
      base: moeda(m.baseCalculo),
      aliquota: "",
      valor: moeda(m.baseCalculo),
      expressao: formula("baseCalculo"),
    },
    {
      etapa: `${nome}, alíquota`,
      base: "",
      aliquota: pct(m.aliquota),
      valor: "",
      expressao: formula("aliquota"),
    },
    ...(m.percentualReducao && m.aliquotaEfetiva
      ? [
          {
            etapa: `${nome}, redução de ${pct(m.percentualReducao)}, alíquota efetiva`,
            base: "",
            aliquota: pct(m.aliquotaEfetiva),
            valor: "",
            expressao: formula("aliquotaEfetiva"),
          },
        ]
      : []),
    {
      etapa: `${nome}, tributo calculado`,
      base: moeda(m.baseCalculo),
      aliquota: pct(efetiva),
      valor: moeda(m.tributoCalculado),
      expressao: formula("tributoCalculado"),
    },
    ...(m.percentualDiferimento && m.valorDiferimento
      ? [
          {
            etapa: `${nome}, diferimento de ${pct(m.percentualDiferimento)}`,
            base: "",
            aliquota: pct(m.percentualDiferimento),
            valor: moeda(m.valorDiferimento),
            expressao: formula("valorDiferimento") ?? formula("percentualDiferimento"),
          },
        ]
      : []),
    {
      etapa: `${nome}, tributo devido`,
      base: "",
      aliquota: "",
      valor: moeda(m.tributoDevido),
      expressao: formula("tributoDevido"),
    },
  ];
};

const memoriaDoItem = (i: ResultadoItemSimulacao): EtapaCalculo[] => {
  const m = i.memoriaCalculo;
  const is = m.impostoSeletivo;
  return [
    ...etapasDoTributo("CBS", m.cbs),
    ...etapasDoTributo("IBS estadual", m.ibsEstadual),
    ...etapasDoTributo("IBS municipal", m.ibsMunicipal),
    ...(is
      ? is.passos.length
        ? is.passos.map((p) => ({
            etapa: `Imposto Seletivo, ${rotuloDoPasso[p.passo] ?? p.passo}`,
            base: "",
            aliquota: "",
            valor: moeda(p.resultado),
            expressao: p.expressao,
          }))
        : [
            {
              etapa: "Imposto Seletivo, valor",
              base: moeda(is.baseCalculo),
              aliquota: is.aliquotaAdValorem ? pct(is.aliquotaAdValorem) : "",
              valor: moeda(is.valor ?? "0.00"),
            },
          ]
      : [
          {
            etapa: "Imposto Seletivo, não incide",
            base: "",
            aliquota: "",
            valor: moeda("0.00"),
          },
        ]),
  ];
};

const descricaoDoItem = (i: ResultadoItemSimulacao) =>
  i.descricao ||
  (i.ncm
    ? `NCM ${formatarCodigo("ncm", i.ncm)}`
    : i.nbs
      ? `NBS ${formatarCodigo("nbs", i.nbs)}`
      : `Item ${i.indice + 1}`);

const paraItemSimulado = (i: ResultadoItemSimulacao): ItemSimulado => ({
  itemId: i.itemId,
  descricao: descricaoDoItem(i),
  quantidade: i.quantidade,
  valor: i.valor,
  estado: i.estadoClassificacao,
  cClassTrib: i.cClassTrib,
  baseLegal: i.baseLegal ? paraBaseLegal(i.baseLegal.texto, i.baseLegal.cClassTrib) : undefined,
  cbs: i.cbs.tributoDevido,
  ibs: i.ibs,
  is: i.impostoSeletivo ?? "0.00",
  memoria: memoriaDoItem(i),
});

const versaoDaTela = (v: { id: string; rotulo: string; dataPublicacao: string }) => ({
  id: v.id,
  rotulo: v.rotulo,
  data: formatarData(v.dataPublicacao),
});

// Numeração em quatro dígitos ("0005"); a avulsa não tem número (0).
const numeroDaTela = (n: number) => (n ? String(n).padStart(4, "0") : "");

export const paraSimulacao = (s: SimulacaoDaApi): Simulacao => ({
  id: s.id,
  empresaId: s.empresaId ?? undefined,
  numero: numeroDaTela(s.numero),
  criadaEm: dataCivilDe(s.criadaEm),
  dataOperacao: s.entrada.dataOperacao,
  uf: s.entrada.uf,
  municipio: s.entrada.municipio,
  versao: versaoDaTela(s.resultado.versao),
  salva: s.salva,
  originalId: s.simulacaoOriginalId ?? undefined,
  itens: s.resultado.itens.map(paraItemSimulado),
  totais: {
    cbs: s.resultado.totais.cbs,
    ibs: s.resultado.totais.ibs,
    is: s.resultado.totais.impostoSeletivo,
    devido: s.resultado.totais.devido,
  },
});

const paraResumo = (s: ListaSimulacoes["simulacoes"][number]): ResumoDeSimulacao => ({
  id: s.id,
  numero: numeroDaTela(s.numero),
  dataOperacao: s.dataOperacao,
  uf: s.uf,
  totalItens: s.totalItens,
  devido: s.totais.devido,
  versao: versaoDaTela(s.versao),
});

export const listarSimulacoesDaApi = async (
  empresaId: string,
  f: { q?: string; desatualizadas?: boolean; pagina?: number },
  tamanhoPagina: number,
) => {
  const r = await api.simulacoes(empresaId, {
    q: f.q?.trim(),
    desatualizadas: f.desatualizadas ? "1" : undefined,
    pagina: f.pagina ?? 1,
    tamanhoPagina,
  });
  return {
    linhas: r.simulacoes.map(paraResumo),
    total: r.paginacao.totalItens,
    pagina: r.paginacao.pagina,
    paginas: Math.max(1, r.paginacao.totalPaginas),
    totalSalvas: r.totalSalvas,
  };
};

export const obterSimulacaoDaApi = async (empresaId: string, id: string) =>
  paraSimulacao(await api.simulacao(empresaId, id));

// Itens do catálogo com Classificação, para escolher na Nova Simulação.
// shortcut: lê no máximo 500 Itens (5 páginas de 100); vira busca no servidor com catálogos maiores.
export const itensParaSimularDaApi = async (empresaId: string): Promise<Item[]> => {
  const itens: Item[] = [];
  for (let pagina = 1; pagina <= 5; pagina++) {
    const r = await listarItensDaApi(empresaId, { pagina }, 100);
    itens.push(...r.linhas.filter((i) => i.classificacao));
    if (pagina >= r.paginas) break;
  }
  return itens;
};

// Uso de Simulações do mês, para o aviso de limite e o bloqueio de simular (7.4).
export const obterUsoDeSimulacoes = async () => {
  const p = await api.meuPlano();
  const u = p.uso.simulacoes;
  return {
    usadas: u.usadas,
    limite: u.limite ?? u.usadas,
    plano: p.plano === "pro" ? ("Pro" as const) : ("Gratuito" as const),
    situacao: u.situacao,
    atingido: u.situacao === "atingido",
  };
};
export type UsoDeSimulacoes = Awaited<ReturnType<typeof obterUsoDeSimulacoes>>;
