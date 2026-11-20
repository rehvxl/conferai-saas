// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; CNPJs com dígito
// verificador válido, mas inventados; códigos fiscais fora de qualquer tabela (o capítulo 99 de NCM não
// existe); Versões, datas e alíquotas inventadas, nenhuma conferida contra a Receita. Mesmo conjunto de
// ideias do web (`apps/web/dominio/ilustrativo`), reescrito para o app ter o seu próprio.
import type {
  Aviso,
  BaseLegal,
  CodigoDaTabela,
  Empresa,
  Item,
  NomeTabela,
  OpcaoDeSimulacao,
  VersaoTabelas,
} from "./tipos";

export const HOJE = "2026-11-20";
export const VERSAO_VIGENTE: VersaoTabelas = { id: "T-0043", data: "03/11/2026" };
export const VERSAO_ANTERIOR: VersaoTabelas = { id: "T-0042", data: "01/10/2026" };
// Última vez que o aparelho baixou as tabelas e os dados da Conta (usada no modo sem internet).
export const ULTIMA_SINCRONIZACAO = "20/11/2026 às 08:12";

export const conta = {
  email: "contador@exemplo.com.br",
  plano: "Pro",
  renovaEm: "01/12/2026",
  uso: {
    classificacoes: { usadas: 812, limite: 1000 as number | null },
    simulacoes: { usadas: 37, limite: null as number | null },
    empresas: { usadas: 8, limite: null as number | null },
  },
};

export const empresas: Empresa[] = [
  {
    id: "e_7k2m9q",
    nomeCurto: "Empresa Exemplo 01",
    razaoSocial: "Exemplo 01 Comércio de Embalagens Ltda",
    cnpj: "00.000.001/0001-36",
    regime: "Lucro Presumido",
    municipio: "Campinas",
    uf: "SP",
    pendencias: { semClassificacao: 2, sugeridas: 6, aRevisar: 2, afetados: 2 },
  },
  {
    id: "e_3x8d4w",
    nomeCurto: "Empresa Exemplo 02",
    razaoSocial: "Exemplo 02 Distribuidora de Alimentos Ltda",
    cnpj: "00.000.002/0001-80",
    regime: "Lucro Real",
    municipio: "Belo Horizonte",
    uf: "MG",
    pendencias: { semClassificacao: 0, sugeridas: 5, aRevisar: 0, afetados: 5 },
  },
  {
    id: "e_5t1v7n",
    nomeCurto: "Empresa Exemplo 03",
    razaoSocial: "Exemplo 03 Serviços de Manutenção Ltda",
    cnpj: "00.000.003/0001-62",
    regime: "Simples Nacional",
    municipio: "Curitiba",
    uf: "PR",
    pendencias: { semClassificacao: 1, sugeridas: 0, aRevisar: 0, afetados: 0 },
  },
];

const base = (n: number): BaseLegal => ({
  norma: "LC 214/2025",
  dispositivo: `art. ${String(n).padStart(3, "0")} (exemplo)`,
  trecho:
    "Texto ilustrativo do dispositivo, no lugar do trecho que o motor cita da norma, da tabela ou do regulamento.",
});
const cod = (n: number) => ({
  ncmNbs: `9901.00.${String(n).padStart(2, "0")}`,
  cst: String((n % 6) * 10).padStart(3, "0"),
  cClassTrib: String(900000 + n),
});

const E = "e_7k2m9q";
const confirmada = (id: string, d: string, n: number, extra: Partial<Item> = {}): Item => ({
  id,
  empresaId: E,
  descricao: d,
  tipo: "mercadoria",
  estado: "confirmada",
  origem: "regra",
  codigos: cod(n),
  baseLegal: base(n),
  confirmadaPor: "Você",
  confirmadaEm: "14/10/2026",
  ...extra,
});
const sugerida = (id: string, d: string, n: number, extra: Partial<Item> = {}): Item => ({
  id,
  empresaId: E,
  descricao: d,
  tipo: "mercadoria",
  estado: "sugerida",
  origem: "ia",
  codigos: cod(n),
  baseLegal: base(n),
  justificativa:
    "A descrição aponta para o grupo de embalagens plásticas, e a regra da tabela dá resposta única para o código informado.",
  confianca: "alta",
  ...extra,
});

export const itensIniciais: Item[] = [
  confirmada("i_7k2001", "Caixa de papelão ondulado, 40 x 30 cm", 1, {
    afetadoPor: "T-0043",
  }),
  confirmada("i_7k2002", "Fita adesiva transparente, rolo de 48 mm", 2),
  confirmada("i_7k2003", "Filme plástico esticável, bobina de 25 cm", 3, { origem: "ia" }),
  confirmada("i_7k2004", "Saco plástico para lixo, 100 litros", 4, { afetadoPor: "T-0043" }),
  sugerida("i_7k2045", "Embalagem plástica para alimentos, pote de 500 ml", 5),
  sugerida("i_7k2046", "Etiqueta autoadesiva em rolo, 10 x 5 cm", 6),
  sugerida("i_7k2047", "Bandeja de isopor para alimentos, 20 unidades", 7),
  sugerida("i_7k2039", "Material de limpeza para uso industrial", 8, {
    confianca: "baixa",
    aRevisar: "Confiança baixa: a descrição serve a mais de uma posição.",
    justificativa:
      "A descrição é genérica e cabe em duas posições; a IA escolheu a de uso industrial, sem outra evidência.",
  }),
  sugerida("i_7k2040", "Peça de reposição sem descrição de aplicação", 9, {
    confianca: "baixa",
    aRevisar: "Sem validação contra a tabela da Versão T-0043.",
  }),
  sugerida("i_7k2048", "Serviço de transporte municipal de cargas", 10, {
    tipo: "servico",
    origem: "regra",
    justificativa: undefined,
    confianca: undefined,
  }),
  {
    id: "i_7k2053",
    empresaId: E,
    descricao: "Produto novo ainda sem NCM",
    tipo: "mercadoria",
    estado: "sem-classificacao",
  },
  {
    id: "i_7k2054",
    empresaId: E,
    descricao: "Serviço de consultoria em logística",
    tipo: "servico",
    estado: "sem-classificacao",
  },
];

export const tabelas: { id: NomeTabela; nome: string }[] = [
  { id: "ncm", nome: "NCM" },
  { id: "nbs", nome: "NBS" },
  { id: "cst", nome: "CST" },
  { id: "cclasstrib", nome: "cClassTrib" },
];

const gerar = (tabela: NomeTabela, total: number): CodigoDaTabela[] =>
  Array.from({ length: total }, (_, i) => i + 1).map((n) => ({
    tabela,
    codigo:
      tabela === "ncm"
        ? `9901.00.${String(n).padStart(2, "0")}`
        : tabela === "nbs"
          ? `9.9901.00.${String(n).padStart(2, "0")}`
          : tabela === "cst"
            ? String(n * 10).padStart(3, "0")
            : String(900000 + n),
    descricao:
      tabela === "ncm"
        ? `Mercadoria de exemplo, posição ${String(n).padStart(2, "0")}`
        : tabela === "nbs"
          ? `Serviço de exemplo, posição ${String(n).padStart(2, "0")}`
          : tabela === "cst"
            ? `Situação tributária de exemplo ${String(n).padStart(2, "0")}`
            : `Classificação tributária de exemplo ${String(n).padStart(2, "0")}`,
    vigenteDesde: n % 5 === 0 ? "02/09/2026" : "04/08/2026",
    baseLegal: tabela === "cst" ? undefined : base(n),
  }));

export const codigos: Record<NomeTabela, CodigoDaTabela[]> = {
  ncm: gerar("ncm", 12),
  nbs: gerar("nbs", 8),
  cst: gerar("cst", 8),
  cclasstrib: gerar("cclasstrib", 12),
};

export const avisosIniciais: Aviso[] = [
  {
    id: "a_1",
    tipo: "versao",
    titulo: "Versão T-0043 afeta 9 Itens confirmados",
    texto:
      "A Versão das tabelas T-0043, de 03/11/2026, muda a regra de 9 Itens que você já confirmou, em 2 Empresas atendidas.",
    em: "03/11/2026",
    lido: false,
    destino: { rotulo: "Ver os Itens afetados", href: "/empresas/e_7k2m9q/itens?estado=afetados" },
  },
  {
    id: "a_2",
    tipo: "lote",
    titulo: "Lote concluído com 14 falhas",
    texto:
      "O lote catalogo-2026.xlsx terminou: 1.226 Itens sugeridos, dos quais 183 a revisar. As 14 falhas se repetem na web.",
    em: "19/11/2026",
    lido: false,
    destino: { rotulo: "Revisar os a revisar", href: "/empresas/e_7k2m9q/itens?estado=a-revisar" },
  },
  {
    id: "a_3",
    tipo: "auditoria",
    titulo: "Auditoria concluída",
    texto:
      "A Auditoria de 120 documentos terminou, com 7 divergências. O relatório completo e a correção ficam na web.",
    em: "18/11/2026",
    lido: true,
    destino: null,
  },
  {
    id: "a_4",
    tipo: "limite",
    titulo: "812 de 1.000 Classificações no mês",
    texto:
      "Você usou mais de 80% das Classificações do Plano Pro. O limite renova em 01/12/2026. Ler, editar e exportar continuam disponíveis.",
    em: "17/11/2026",
    lido: true,
    destino: null,
  },
];

export const opcoesDeSimulacao: OpcaoDeSimulacao[] = [
  {
    itemId: "i_7k2001",
    rotulo: "Caixa de papelão ondulado",
    cClassTrib: "900001",
    estado: "confirmada",
    cbsBps: 900,
    ibsBps: 1800,
    reducaoBps: 0,
    baseLegal: base(1),
  },
  {
    itemId: "i_7k2004",
    rotulo: "Saco plástico para lixo",
    cClassTrib: "900004",
    estado: "confirmada",
    cbsBps: 900,
    ibsBps: 1800,
    reducaoBps: 6000,
    baseLegal: base(4),
  },
  {
    itemId: "i_7k2045",
    rotulo: "Pote de 500 ml, só sugerida",
    cClassTrib: "900005",
    estado: "sugerida",
    cbsBps: 900,
    ibsBps: 1800,
    reducaoBps: 0,
    baseLegal: base(5),
  },
];

export const itensDaEmpresa = (empresaId: string, itens: Item[]) =>
  itens.filter((i) => i.empresaId === empresaId);
