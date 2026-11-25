// Dados dos protótipos de motion da landing. Os códigos e a base legal vêm da tabela oficial V0073 da Receita
// (09/11/2026), conferidos na API local; o texto do art. 125 vem do corpus legal carregado. Nomes comerciais
// dos Itens são de exemplo.

export const VERSAO = { codigo: "V0073", data: "09/11/2026" } as const;

export const ART_125 = {
  rotulo: "LC 214/2025, art. 125",
  texto:
    "Ficam reduzidas a zero as alíquotas do IBS e da CBS incidentes sobre as vendas de produtos destinados à alimentação humana relacionados no Anexo I desta Lei Complementar, com a especificação das respectivas classificações da NCM/SH […]",
} as const;

export const LEITE = {
  descricao: "Leite UHT",
  ncm: "0401.10.10",
  cst: "200",
  cClassTrib: "200003",
  descricaoTabela: "Vendas de produtos destinados à alimentação humana (Anexo I)",
} as const;

export type LinhaDaPlanilha = {
  descricao: string;
  ncm: string;
  // Como a Classificação nasce: a tabela tem resposta única (regra), mais de uma ou nenhuma.
  resultado:
    | { tipo: "regra"; cClassTrib: string; base: string }
    | { tipo: "revisar"; motivo: string };
};

export const PLANILHA: LinhaDaPlanilha[] = [
  {
    descricao: "Leite UHT integral 1 L",
    ncm: "0401.10.10",
    resultado: { tipo: "regra", cClassTrib: "200003", base: "art. 125" },
  },
  {
    descricao: "Feijão carioca 1 kg",
    ncm: "0713.33.19",
    resultado: { tipo: "regra", cClassTrib: "200003", base: "art. 125" },
  },
  {
    descricao: "Pão de forma 500 g",
    ncm: "1905.90.90",
    resultado: { tipo: "regra", cClassTrib: "200003", base: "art. 125" },
  },
  {
    descricao: "Medicamento genérico",
    ncm: "3004.90.99",
    resultado: { tipo: "revisar", motivo: "Duas respostas na tabela: 200005 ou 200030" },
  },
  {
    descricao: "Smartphone",
    ncm: "8517.13.00",
    resultado: { tipo: "revisar", motivo: "Sem resposta única na tabela: vai para a IA" },
  },
  {
    descricao: "Cerveja de malte",
    ncm: "2203.00.00",
    resultado: { tipo: "revisar", motivo: "Sem resposta única na tabela: vai para a IA" },
  },
];

// Códigos reais para a esteira: NCM e o que a tabela diz.
export const ESTEIRA = [
  "0401.10.10 Leite UHT, 200003",
  "0713.33.19 Feijão, 200003",
  "1905.90.90 Pães e bolachas, 200003",
  "3004.90.99 Medicamentos, 200005 ou 200030",
  "8517.13.00 Smartphones, vai para a IA",
  "2203.00.00 Cervejas de malte, vai para a IA",
  "2402.20.00 Cigarros, vai para a IA",
  "0901.21.00 Café, vai para a IA",
] as const;
