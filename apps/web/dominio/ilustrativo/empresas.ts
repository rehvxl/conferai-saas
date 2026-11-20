// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.
import type { EmpresaAtendida } from "../tipos";

// ---- Empresas atendidas ------------------------------------------------------------------------

export type Semente = [
  id: string,
  nome: string,
  cnpj: string,
  regime: string,
  cnae: string,
  municipio: string,
  uf: string,
  contagens: [sem: number, sug: number, rev: number, conf: number, afetados: number],
  arquivada?: boolean,
];

export const sementes: Semente[] = [
  [
    "e_7k2m9q",
    "Exemplo 01 Comércio de Embalagens",
    "00.000.001/0001-36",
    "Lucro Presumido",
    "1721-4/00",
    "Campinas",
    "SP",
    [8, 14, 3, 38, 4],
  ],
  [
    "e_3x8d4w",
    "Exemplo 02 Distribuidora de Alimentos",
    "00.000.002/0001-80",
    "Lucro Real",
    "4639-7/01",
    "Belo Horizonte",
    "MG",
    [0, 5, 0, 52, 5],
  ],
  [
    "e_9p1c6n",
    "Exemplo 03 Serviços Técnicos",
    "00.000.003/0001-25",
    "Lucro Presumido",
    "7112-0/00",
    "Curitiba",
    "PR",
    [3, 0, 0, 9, 0],
  ],
  [
    "e_2h5v7b",
    "Exemplo 04 Indústria Metalúrgica",
    "00.000.004/0001-70",
    "Lucro Real",
    "2542-0/00",
    "Joinville",
    "SC",
    [0, 0, 0, 24, 0],
  ],
  [
    "e_6t4r8m",
    "Exemplo 05 Farmácia de Manipulação",
    "00.000.005/0001-14",
    "Lucro Presumido",
    "4771-7/02",
    "Recife",
    "PE",
    [12, 7, 2, 4, 0],
  ],
  [
    "e_1y9z3k",
    "Exemplo 06 Construtora e Incorporadora",
    "00.000.006/0001-69",
    "Lucro Real",
    "4120-4/00",
    "Goiânia",
    "GO",
    [0, 0, 0, 0, 0],
  ],
  [
    "e_5f2j7s",
    "Exemplo 07 Transportes Rodoviários",
    "00.000.007/0001-03",
    "Lucro Presumido",
    "4930-2/02",
    "Porto Alegre",
    "RS",
    [1, 2, 0, 14, 0],
  ],
  [
    "e_8w3q6d",
    "Exemplo 08 Papelaria Central",
    "00.000.008/0001-58",
    "Lucro Presumido",
    "4761-0/03",
    "Salvador",
    "BA",
    [0, 0, 0, 6, 0],
    true,
  ],
];

export const empresas: EmpresaAtendida[] = sementes.map(
  ([id, nome, cnpj, regime, cnae, municipio, uf, [sem, sug, rev, conf, afet], arquivada]) => ({
    id,
    razaoSocial: `${nome} Ltda`,
    nomeFantasia: nome.replace(/^Exemplo \d+ /, ""),
    nomeCurto: `Empresa Exemplo ${nome.slice(8, 10)}`,
    cnpj,
    regime,
    cnae,
    municipio,
    uf,
    situacaoCadastral: "ativa",
    arquivada: !!arquivada,
    totalItens: sem + sug + conf,
    pendencias: { semClassificacao: sem, sugeridas: sug, aRevisar: rev, afetadosPorVersao: afet },
  }),
);

// Consulta do CNPJ digitado em E2: fonte pública atrás de interface própria (ADR de integrações).
export const cnpjsDeExemplo = {
  ok: "00.000.009/0001-00",
  baixado: "00.000.010/0001-27",
};
