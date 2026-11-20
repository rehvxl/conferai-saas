// Tipos de domínio do app, só do que as telas M1 a M9 leem. Termos do `GLOSSARY.md`. Dinheiro e alíquota
// em texto decimal, nunca `number` (CODING_STANDARDS.md, Dinheiro e cálculo). Na integração viram
// `z.infer` dos contratos de `@conferai/contratos`, como no web.

export type EstadoDoItem = "sem-classificacao" | "sugerida" | "a-revisar" | "confirmada";
export type Origem = "regra" | "ia";

export type VersaoTabelas = { id: string; data: string };
export type BaseLegal = { norma: string; dispositivo: string; trecho: string };

export type Empresa = {
  id: string;
  nomeCurto: string;
  razaoSocial: string;
  cnpj: string;
  regime: string;
  municipio: string;
  uf: string;
  pendencias: { semClassificacao: number; sugeridas: number; aRevisar: number; afetados: number };
};

export type Item = {
  id: string;
  empresaId: string;
  descricao: string;
  tipo: "mercadoria" | "servico";
  // "a revisar" e "afetado" são marcas, não estados (D5 da arquitetura de informação).
  estado: EstadoDoItem;
  origem?: Origem;
  aRevisar?: string;
  afetadoPor?: string;
  codigos?: { ncmNbs: string; cst: string; cClassTrib: string };
  baseLegal?: BaseLegal;
  justificativa?: string;
  confianca?: "alta" | "média" | "baixa";
  confirmadaPor?: string;
  confirmadaEm?: string;
  revisadaNa?: string;
};

export type NomeTabela = "ncm" | "nbs" | "cst" | "cclasstrib";
export type CodigoDaTabela = {
  tabela: NomeTabela;
  codigo: string;
  descricao: string;
  vigenteDesde: string;
  baseLegal?: BaseLegal;
};

export type Aviso = {
  id: string;
  tipo: "versao" | "lote" | "auditoria" | "limite";
  titulo: string;
  texto: string;
  em: string;
  lido: boolean;
  // Destino da notificação push no app (97); Auditoria só resume e remete à web (suposição 8).
  destino: { rotulo: string; href: string } | null;
};

export type OpcaoDeSimulacao = {
  itemId: string;
  rotulo: string;
  cClassTrib: string;
  estado: EstadoDoItem;
  // Alíquotas publicadas em pontos-base (1% = 100) e redução, ilustrativas.
  cbsBps: number;
  ibsBps: number;
  reducaoBps: number;
  baseLegal: BaseLegal;
};
