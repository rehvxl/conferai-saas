// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.

import type { Aviso, Concessao, ContaDoAdmin } from "../tipos";
import { CONTA_ATIVA, pad } from "./base";

// ---- Avisos ------------------------------------------------------------------------------------

export const avisos: Aviso[] = [
  {
    id: "a_01",
    tipo: "versao",
    titulo: "A Versão T-0043 afeta 9 Itens confirmados em 2 Empresas atendidas",
    texto: "A Classificação continua confirmada até você agir. Revise os Itens afetados.",
    em: "2026-11-03",
    lido: false,
    href: "/tabelas/versoes/T-0043/impacto",
    acao: "Ver impacto",
  },
  {
    id: "a_02",
    tipo: "limite",
    titulo: "Você usou 812 de 1.000 Classificações com IA no mês",
    texto:
      "Ao chegar ao limite não será possível pedir Classificação. Ler, editar e exportar continuam.",
    em: "2026-11-16",
    lido: false,
    href: "/conta/plano",
    acao: "Ver Plano e uso",
  },
  {
    id: "a_05",
    tipo: "auditoria",
    titulo: "A Auditoria 0003 de Exemplo 01 Comércio de Embalagens concluiu",
    texto:
      "24 documentos conferidos. O relatório fica guardado com a Versão das tabelas de cada um.",
    em: "2026-11-09",
    lido: true,
    href: "/empresas/e_7k2m9q/auditorias/aud_5k8n2",
    acao: "Abrir o relatório",
  },
  {
    id: "a_03",
    tipo: "versao",
    titulo: "A Versão T-0042 afetou 3 Itens confirmados em 1 Empresa atendida",
    texto: "Os 3 Itens já foram revisados.",
    em: "2026-10-01",
    lido: true,
    href: "/tabelas/versoes/T-0042/impacto",
    acao: "Ver impacto",
  },
  {
    id: "a_04",
    tipo: "pagamento",
    titulo: "A cobrança de 20/09/2026 falhou",
    texto: "O cartão foi atualizado em 22/09/2026 e a cobrança foi paga. Nada a fazer.",
    em: "2026-09-20",
    lido: true,
    href: "/conta/plano",
    acao: "Ver Plano e uso",
  },
];

// ---- Administração -----------------------------------------------------------------------------

const contasAdmin: [
  string,
  "gratuito" | "pro",
  "assinatura" | "teste" | "nenhuma",
  string,
  number,
  string,
  boolean,
][] = [
  ["contador@exemplo.com.br", "pro", "assinatura", "2026-10-14", 812, "0.26", false],
  ["escritorio.alfa@exemplo.com.br", "pro", "assinatura", "2026-10-20", 1000, "0.32", true],
  ["testador.01@exemplo.com.br", "pro", "teste", "2026-11-02", 140, "0.04", false],
  ["testador.02@exemplo.com.br", "pro", "teste", "2026-11-05", 22, "0.01", false],
  ["contabil.beta@exemplo.com.br", "gratuito", "nenhuma", "2026-11-06", 20, "0.01", true],
  ["maria.exemplo@exemplo.com.br", "gratuito", "nenhuma", "2026-11-08", 9, "0.00", false],
  ["joao.exemplo@exemplo.com.br", "pro", "assinatura", "2026-11-09", 310, "0.10", false],
  ["escritorio.gama@exemplo.com.br", "gratuito", "nenhuma", "2026-11-11", 3, "0.00", false],
  ["contador.delta@exemplo.com.br", "pro", "assinatura", "2026-11-12", 584, "0.19", false],
  ["clara.exemplo@exemplo.com.br", "gratuito", "nenhuma", "2026-11-14", 14, "0.00", false],
];
export const contasDoAdmin: ContaDoAdmin[] = contasAdmin.map(
  ([email, plano, origem, criadaEm, uso, custo, atingido], i) => ({
    id: `c_${pad(i + 1, 3)}`,
    email,
    plano,
    origem,
    criadaEm,
    usoDeIaNoMes: uso,
    custoDeIaNoMes: custo,
    limiteDeGasto: "0.30",
    limiteAtingido: atingido,
  }),
);

export const concessoes: Concessao[] = [
  {
    em: "2026-11-05",
    contaEmail: "testador.02@exemplo.com.br",
    acao: "concedida",
    plano: "pro",
    motivo: "Teste com contador convidado",
    por: CONTA_ATIVA,
  },
  {
    em: "2026-11-02",
    contaEmail: "testador.01@exemplo.com.br",
    acao: "concedida",
    plano: "pro",
    motivo: "Teste com contador convidado",
    por: CONTA_ATIVA,
  },
  {
    em: "2026-10-22",
    contaEmail: "testador.00@exemplo.com.br",
    acao: "revogada",
    plano: "pro",
    motivo: "Período de testes encerrado",
    por: CONTA_ATIVA,
  },
];

export const limiteDeGastoPadrao = "0.30";
