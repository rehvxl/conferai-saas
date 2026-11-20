// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.

import type { Assinatura, Conta, Uso } from "../tipos";
import { CONTA_ATIVA } from "./base";

// ---- Conta, Plano e uso ------------------------------------------------------------------------

export const conta: Conta = {
  email: CONTA_ATIVA,
  nomeEscritorio: "Escritório Exemplo Contabilidade",
  crc: "CRC-XX 000000/O",
  aceiteTermosEm: "2026-10-14",
  provedores: [
    { nome: "E-mail e senha", ligado: true },
    { nome: "Google", ligado: false },
  ],
  dono: true,
};

export const limitesDoPlano = {
  gratuito: { empresas: 1, classificacoes: 20, simulacoes: 20 },
  pro: { empresas: null, classificacoes: 1000, simulacoes: null },
} as const;

export const usoPro: Uso = {
  empresas: { usadas: 8, limite: null },
  classificacoes: { usadas: 812, limite: 1000 },
  simulacoes: { usadas: 37, limite: null },
  renovaEm: "2026-12-01",
};

export const usoGratuitoNoLimite: Uso = {
  empresas: { usadas: 1, limite: 1 },
  classificacoes: { usadas: 20, limite: 20 },
  simulacoes: { usadas: 20, limite: 20 },
  renovaEm: "2026-12-01",
};

export const usoGratuitoAcimaDoLimite: Uso = {
  empresas: { usadas: 3, limite: 1 },
  classificacoes: { usadas: 20, limite: 20 },
  simulacoes: { usadas: 20, limite: 20 },
  renovaEm: "2026-12-01",
};

export const assinaturas: Record<string, Assinatura> = {
  "pro-ativo": { plano: "pro", estado: "pro-ativo", proximaCobranca: "2026-12-01" },
  gratuito: { plano: "gratuito", estado: "gratuito" },
  processando: { plano: "gratuito", estado: "processando" },
  "pro-cancelado": { plano: "pro", estado: "pro-cancelado", vigenteAte: "2026-12-01" },
  "pagamento-pendente": {
    plano: "pro",
    estado: "pagamento-pendente",
    prazoDoPagamento: "2026-11-26",
  },
  "conta-de-teste": {
    plano: "pro",
    estado: "conta-de-teste",
    concedidaEm: "2026-11-02",
    fimDaConcessao: "2027-01-31",
    motivoDaConcessao: "Teste com contador convidado",
  },
};
