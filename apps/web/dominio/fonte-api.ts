// Leituras integradas à API (C2 e AD1 por ora), só no servidor: dependem da sessão da requisição. Ficam fora
// de `fonte.ts`, que também é importado por componentes de cliente. Cada função devolve o formato que a tela
// já consumia dos protótipos.
import type {
  ContaDoAdmin as ContaDoAdminDaApi,
  EmpresaAtendida as EmpresaDaApi,
  PlanoDaConta,
} from "@conferai/contratos";
import { cache } from "react";
import { mascararCnpj } from "../componentes/ui/cnpj";
import { api, apiIntegrada, ErroDaApi } from "./api";
import { conta } from "./fixtures";
import { dataCivilDe } from "./formatar";
import type { Assinatura, Concessao, ContaNaLista, EmpresaAtendida, Uso } from "./tipos";

// O shell do painel não pode cair junto com a API nem exigir login (ele serve também as telas públicas):
// sem API ou sem sessão ele só fica sem os dados da Conta; qualquer outro erro segue.
export const seSemApiOuSessao =
  <T>(reserva: T) =>
  (erro: unknown) => {
    if (erro instanceof ErroDaApi && (erro.status === 0 || erro.status === 401)) return reserva;
    throw erro;
  };

// Dono do produto: na integração vem da API (lista de e-mails da configuração); nos protótipos, da Conta
// ilustrativa.
export const ehDonoDoProduto = async (opcional = false) =>
  apiIntegrada() ? (await api.eu(opcional)).administrador : conta.dono;

const paraUso = (p: PlanoDaConta): Uso => ({
  empresas: p.uso.empresas,
  classificacoes: p.uso.classificacoes,
  simulacoes: p.uso.simulacoes,
  renovaEm: p.uso.renovaEm,
});

const paraAssinatura = (p: PlanoDaConta, voltouDoCheckout: boolean): Assinatura => {
  const a = p.assinatura;
  if (p.origem === "assinatura") {
    if (a.estado === "cancelada")
      return { plano: p.plano, estado: "pro-cancelado", vigenteAte: a.vigenteAte ?? undefined };
    if (a.estado === "pagamento_pendente")
      return {
        plano: p.plano,
        estado: "pagamento-pendente",
        prazoDoPagamento: a.prazoDoPagamento ?? undefined,
      };
    return { plano: p.plano, estado: "pro-ativo", proximaCobranca: a.proximaCobranca ?? undefined };
  }
  // Voltou do checkout e o webhook ainda não chegou: o Plano muda quando o Stripe confirmar.
  if (voltouDoCheckout && p.plano === "gratuito")
    return { plano: "gratuito", estado: "processando" };
  return p.origem === "teste" && p.concessao
    ? {
        plano: p.plano,
        estado: "conta-de-teste",
        concedidaEm: dataCivilDe(p.concessao.concedidaEm),
        fimDaConcessao: p.concessao.fimEm ?? undefined,
        motivoDaConcessao: p.concessao.motivo,
      }
    : { plano: p.plano, estado: "gratuito" };
};

// C2: Plano, origem, uso do mês e a pior situação entre os limites (aviso a partir de 80%, história 19).
export const obterPlanoDaConta = async (voltouDoCheckout = false) => {
  const p = await api.meuPlano();
  const situacoes = [p.uso.empresas, p.uso.classificacoes, p.uso.simulacoes].map((u) => u.situacao);
  return {
    assinatura: paraAssinatura(p, voltouDoCheckout),
    assinaturaDisponivel: p.assinatura.disponivel,
    uso: paraUso(p),
    plano: p.plano,
    situacao: situacoes.includes("atingido")
      ? ("atingido" as const)
      : situacoes.includes("proximo")
        ? ("proximo" as const)
        : ("normal" as const),
  };
};

const paraContaNaLista = (c: ContaDoAdminDaApi): ContaNaLista => ({
  ...c,
  criadaEm: dataCivilDe(c.criadaEm),
});

export const listarContasDaApi = async (f: {
  q?: string;
  plano?: string;
  origem?: string;
  pagina?: number;
}) => {
  const r = await api.contasDoAdmin({
    tamanhoPagina: 10,
    pagina: f.pagina ?? 1,
    q: f.q,
    plano: f.plano === "gratuito" || f.plano === "pro" ? f.plano : undefined,
    origem: f.origem === "teste" || f.origem === "assinatura" ? f.origem : undefined,
  });
  return {
    linhas: r.linhas.map(paraContaNaLista),
    total: r.totalItens,
    pagina: r.pagina,
    paginas: Math.max(1, r.totalPaginas),
  };
};

export const listarConcessoesDaApi = async (): Promise<Concessao[]> => {
  const { eventos } = await api.historicoDeConcessoes();
  return eventos.map((e) => ({
    em: dataCivilDe(e.em),
    contaEmail: e.contaEmail ?? "Conta removida",
    acao: e.acao,
    plano: e.plano,
    motivo: e.motivo,
    por: e.por ?? "Conta removida",
  }));
};

// Uso de Classificações na barra superior do painel (4.1).
export const obterUsoNaBarra = async () => {
  const p = await api.meuPlano(true);
  return {
    plano: p.plano === "pro" ? ("Pro" as const) : ("Gratuito" as const),
    usadas: p.uso.classificacoes.usadas,
    limite: p.uso.classificacoes.limite ?? 0,
  };
};

// ---- Empresas atendidas (E1 a E4) --------------------------------------------------------------

// Itens e Classificações ainda não existem na API (módulo `catalogo`): contagens e pendências ficam zeradas
// até lá, sem inventar número.
const paraEmpresa = (e: EmpresaDaApi): EmpresaAtendida => ({
  id: e.id,
  razaoSocial: e.razaoSocial,
  nomeFantasia: e.nomeFantasia,
  nomeCurto: e.nomeFantasia || e.razaoSocial,
  cnpj: mascararCnpj(e.cnpj),
  regime: e.regime,
  cnae: e.cnae,
  municipio: e.municipio,
  uf: e.uf,
  situacaoCadastral: e.situacaoCadastral,
  arquivada: e.arquivada,
  totalItens: 0,
  pendencias: { semClassificacao: 0, sugeridas: 0, aRevisar: 0, afetadosPorVersao: 0 },
});

// Várias partes da mesma requisição (cabeçalho, título, página) pedem a mesma Empresa: uma chamada só.
export const obterEmpresaDaApi = cache(async (id: string) => paraEmpresa(await api.empresa(id)));

export const listarEmpresasDaApi = async (
  f: {
    q?: string;
    situacao?: "ativas" | "arquivadas";
    regime?: string;
    ordem?: "razao" | "regime" | "pendencias";
    pagina?: number;
  },
  tamanhoPagina: number,
) => {
  const r = await api.empresas({
    q: f.q?.trim(),
    situacao: f.situacao,
    regime: f.regime,
    // Sem Itens, não há pendências para ordenar: cai na razão social.
    ordem: f.ordem === "regime" ? "regime" : "razao",
    pagina: f.pagina ?? 1,
    tamanhoPagina,
  });
  return {
    linhas: r.empresas.map(paraEmpresa),
    total: r.paginacao.totalItens,
    pagina: r.paginacao.pagina,
    paginas: Math.max(1, r.paginacao.totalPaginas),
  };
};

// Para a paleta Ctrl/⌘ K: a mais recente primeiro e as arquivadas por último.
// shortcut: recência é a data do cadastro e só as 100 primeiras entram na paleta; vira último acesso e
// busca no servidor quando houver carteiras maiores.
export const listarEmpresasRecentesDaApi = async (opcional: boolean) => {
  const r = await api.empresas(
    { situacao: "todas", ordem: "recentes", tamanhoPagina: 100 },
    opcional,
  );
  return r.empresas.map(paraEmpresa).sort((a, b) => Number(a.arquivada) - Number(b.arquivada));
};

// Uso do limite de Empresas atendidas, para o aviso de E1 e E2.
export const obterUsoDeEmpresas = async () => {
  const p = await api.meuPlano();
  return { ...p.uso.empresas, plano: p.plano === "pro" ? ("Pro" as const) : ("Gratuito" as const) };
};
