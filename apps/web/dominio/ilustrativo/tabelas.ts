// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.

import type { CodigoDaTabela, ImpactoPorEmpresa, MudancaDeCodigo, NomeTabela } from "../tipos";
import { pad } from "./base";
import { empresas } from "./empresas";
import { baseLegalDe, itensDaEmpresa } from "./itens";
import { versaoVigente } from "./versoes";

// ---- Tabelas e Versões -------------------------------------------------------------------------

export const tabelasDisponiveis: {
  id: NomeTabela;
  nome: string;
  descricao: string;
  total: number;
}[] = [
  {
    id: "ncm",
    nome: "NCM",
    descricao: "Nomenclatura Comum do Mercosul, para mercadorias.",
    total: 40,
  },
  {
    id: "nbs",
    nome: "NBS",
    descricao: "Nomenclatura Brasileira de Serviços, para serviços.",
    total: 24,
  },
  { id: "cst", nome: "CST", descricao: "Código de Situação Tributária de CBS e IBS.", total: 18 },
  {
    id: "cclasstrib",
    nome: "cClassTrib",
    descricao: "Classificação tributária, ligada a um CST.",
    total: 40,
  },
  {
    id: "aliquotas",
    nome: "Alíquotas",
    descricao: "Alíquotas de referência por tributo e vigência.",
    total: 12,
  },
  {
    id: "fundamentacao-legal",
    nome: "Fundamentação legal",
    descricao: "Dispositivos da LC 214/2025 e do regulamento citados nas regras.",
    total: 30,
  },
];

const descricaoDa: Record<NomeTabela, (n: number) => string> = {
  ncm: (n) => `Mercadoria de exemplo, posição ${pad(n, 2)}`,
  nbs: (n) => `Serviço de exemplo, posição ${pad(n, 2)}`,
  cst: (n) => `Situação tributária de exemplo ${pad(n, 2)}`,
  cclasstrib: (n) => `Classificação tributária de exemplo ${pad(n, 2)}`,
  aliquotas: (n) => `Alíquota de referência de exemplo ${pad(n, 2)}`,
  "fundamentacao-legal": (n) => `Dispositivo de exemplo ${pad(n, 2)}`,
};
const codigoDa: Record<NomeTabela, (n: number) => string> = {
  ncm: (n) => `9901.00.${pad(n, 2)}`,
  nbs: (n) => `9.9901.00.${pad(n, 2)}`,
  cst: (n) => pad(n * 10, 3),
  cclasstrib: (n) => pad(900000 + n, 6),
  aliquotas: (n) => `REF-${pad(n, 3)}`,
  "fundamentacao-legal": (n) => `LC214-${pad(n, 3)}`,
};

export const codigosDaTabela = (tabela: NomeTabela): CodigoDaTabela[] => {
  const total = tabelasDisponiveis.find((t) => t.id === tabela)?.total ?? 0;
  return Array.from({ length: total }, (_, i) => i + 1).map((n) => ({
    tabela,
    codigo: codigoDa[tabela](n),
    descricao: descricaoDa[tabela](n),
    vigenteDesde: n % 5 === 0 ? "2026-09-02" : "2026-08-04",
    baseLegal: tabela === "fundamentacao-legal" ? undefined : baseLegalDe(n),
    regras:
      tabela === "cclasstrib"
        ? [
            { rotulo: "CST", valor: pad((n % 6) * 10, 3) },
            { rotulo: "Redução da alíquota", valor: n % 3 === 0 ? "60,0000%" : "0,0000%" },
          ]
        : tabela === "aliquotas"
          ? [{ rotulo: "Alíquota de referência", valor: n % 2 ? "9,0000%" : "18,0000%" }]
          : [],
    versoesEmQueMuda: n % 4 === 0 ? ["T-0043", "T-0041"] : n % 7 === 0 ? ["T-0042"] : [],
  }));
};

export const mudancas: MudancaDeCodigo[] = [
  {
    tabela: "cclasstrib",
    codigo: "900003",
    tipo: "alterado",
    antes: "Redução de 60,0000%",
    depois: "Redução de 30,0000%",
  },
  { tabela: "cclasstrib", codigo: "900011", tipo: "alterado", antes: "CST 010", depois: "CST 200" },
  {
    tabela: "cclasstrib",
    codigo: "900041",
    tipo: "acrescentado",
    depois: "Classificação tributária de exemplo 41",
  },
  {
    tabela: "cclasstrib",
    codigo: "900042",
    tipo: "acrescentado",
    depois: "Classificação tributária de exemplo 42",
  },
  {
    tabela: "cclasstrib",
    codigo: "900008",
    tipo: "removido",
    antes: "Classificação tributária de exemplo 08",
  },
  {
    tabela: "ncm",
    codigo: "9901.00.12",
    tipo: "alterado",
    antes: "cClassTrib 900002",
    depois: "cClassTrib 900003",
  },
  {
    tabela: "ncm",
    codigo: "9901.00.27",
    tipo: "alterado",
    antes: "cClassTrib 900005",
    depois: "cClassTrib 900011",
  },
  {
    tabela: "ncm",
    codigo: "9901.00.41",
    tipo: "acrescentado",
    depois: "Mercadoria de exemplo, posição 41",
  },
  {
    tabela: "aliquotas",
    codigo: "REF-002",
    tipo: "alterado",
    antes: "18,0000%",
    depois: "17,7000%",
  },
  {
    tabela: "fundamentacao-legal",
    codigo: "LC214-031",
    tipo: "acrescentado",
    depois: "Dispositivo de exemplo 31",
  },
  {
    tabela: "nbs",
    codigo: "9.9901.00.09",
    tipo: "alterado",
    antes: "cClassTrib 900001",
    depois: "cClassTrib 900004",
  },
  {
    tabela: "cst",
    codigo: "180",
    tipo: "alterado",
    antes: "Situação de exemplo 18",
    depois: "Situação de exemplo 18, texto revisado",
  },
];

export const impactoDaVersao = (versaoId: string): ImpactoPorEmpresa[] =>
  versaoId !== versaoVigente.id
    ? []
    : empresas
        .filter((e) => e.pendencias.afetadosPorVersao > 0)
        .map((e) => ({
          empresaId: e.id,
          razaoSocial: e.razaoSocial,
          cnpj: e.cnpj,
          afetados: itensDaEmpresa(e.id)
            .filter((i) => i.afetadoPorVersaoId === versaoId)
            .map((i) => ({
              itemId: i.id,
              descricao: i.descricao,
              cClassTrib: i.classificacao?.codigos.cClassTrib ?? "",
              resumo: "A redução do cClassTrib mudou de 60,0000% para 30,0000%.",
            })),
        }));
