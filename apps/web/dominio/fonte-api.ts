// Leituras integradas à API (C2 e AD1 por ora), só no servidor: dependem da sessão da requisição. Ficam fora
// de `fonte.ts`, que também é importado por componentes de cliente. Cada função devolve o formato que a tela
// já consumia dos protótipos.
import type { ContaDoAdmin as ContaDoAdminDaApi, PlanoDaConta } from "@conferai/contratos";
import { api, apiIntegrada, ErroDaApi } from "./api";
import { conta } from "./fixtures";
import { dataCivilDe } from "./formatar";
import type { Assinatura, Concessao, ContaNaLista, Uso } from "./tipos";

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
