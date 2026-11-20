// Tipos de domínio da interface da onda 1. Hoje descrevem o que as telas consomem; na integração, os
// contratos Zod de `@conferai/contratos` passam a ser a fonte e estes tipos viram `z.infer` deles, sem
// mudar as telas. Termos do `GLOSSARY.md`. Dinheiro e alíquota viajam como texto decimal ("1250.00",
// "9.0000"), nunca como `number` (CODING_STANDARDS.md, Dinheiro e cálculo).
import type { SituacaoCadastral } from "@conferai/contratos";
import type { BaseLegal } from "../componentes/ui/citacao-base-legal";
import type { EtapaCalculo } from "../componentes/ui/memoria-calculo";
import type { EmpresaAtendida as EmpresaDaPaleta } from "../componentes/ui/paleta-comandos";
import type { Origem } from "../componentes/ui/selo-estado";
import type { VersaoTabelas } from "../componentes/ui/selo-versao-tabelas";

export type { EventoHistorico } from "../componentes/ui/historico-eventos";
export type { BaseLegal, EtapaCalculo, Origem, VersaoTabelas };

export type PlanoId = "gratuito" | "pro";

export type BaseLegalComTrecho = BaseLegal & { trecho: string };

// ---- Empresas atendidas ------------------------------------------------------------------------

export type Pendencias = {
  semClassificacao: number;
  sugeridas: number;
  // Subconjunto de `sugeridas` (D5).
  aRevisar: number;
  afetadosPorVersao: number;
};

export type EmpresaAtendida = EmpresaDaPaleta & {
  nomeFantasia: string;
  nomeCurto: string;
  cnae: string;
  municipio: string;
  uf: string;
  situacaoCadastral: SituacaoCadastral;
  arquivada: boolean;
  totalItens: number;
  pendencias: Pendencias;
};

// O regime não vem da fonte pública (só a opção pelo Simples Nacional): quando falta, o contador escolhe.
export type DadosPublicosDoCnpj = Omit<
  Pick<
    EmpresaAtendida,
    "razaoSocial" | "nomeFantasia" | "cnae" | "municipio" | "uf" | "regime" | "situacaoCadastral"
  >,
  "regime"
> & { regime: string | null };

export type ResultadoConsultaCnpj =
  | { tipo: "ok"; dados: DadosPublicosDoCnpj }
  | { tipo: "baixado"; dados: DadosPublicosDoCnpj }
  | { tipo: "nao-encontrado" }
  | { tipo: "indisponivel" };

// ---- Itens e Classificação ---------------------------------------------------------------------

export type EstadoDoItem = "sem-classificacao" | "sugerida" | "a-revisar" | "confirmada";
export type Confianca = "alta" | "média" | "baixa";

export type ClassificacaoDoItem = {
  // "a revisar" é marca sobre a sugerida, não um estado (D5).
  estado: "sugerida" | "confirmada";
  origem: Origem;
  aRevisar?: { motivo: string };
  codigos: { ncmNbs: string; cst: string; cClassTrib: string };
  versao: VersaoTabelas;
  baseLegal: BaseLegalComTrecho;
  // Só a IA justifica e tem confiança; a regra da tabela dispensa os dois (44).
  justificativa?: string;
  confianca?: Confianca;
  confirmadaPor?: string;
  confirmadaEm?: string;
  // A checagem da API: o cClassTrib existe para o NCM ou NBS na Versão (ausente nos protótipos).
  vinculada?: boolean;
};

export type EventoDaClassificacao = {
  em: string;
  conta: string;
  acao: string;
  versaoId: string;
};

export type Item = {
  id: string;
  empresaId: string;
  descricao: string;
  tipo: "mercadoria" | "servico";
  // NCM para mercadoria, NBS para serviço; opcional (31).
  codigoInformado?: string;
  unidade: string;
  // Versão posterior que afeta o Item confirmado (39): marca, não estado.
  afetadoPorVersaoId?: string;
  classificacao?: ClassificacaoDoItem;
  // Já passou por ato de uma Conta: a API não exclui um Item assim, porque o histórico não se apaga.
  comDecisao?: boolean;
  historico: EventoDaClassificacao[];
};

export const estadoDoItem = (i: Item): EstadoDoItem =>
  !i.classificacao
    ? "sem-classificacao"
    : i.classificacao.estado === "confirmada"
      ? "confirmada"
      : i.classificacao.aRevisar
        ? "a-revisar"
        : "sugerida";

export type ContagemPorEstado = {
  todos: number;
  semClassificacao: number;
  sugeridas: number;
  aRevisar: number;
  confirmadas: number;
  afetadosPorVersao: number;
};

export type LinhaRejeitada = { linha: number; motivo: string; conteudo: string };

export type ImportacaoDeItens = {
  id: string;
  empresaId: string;
  arquivo: string;
  lidas: number;
  aceitas: number;
  aceitasSemClassificacao: number;
  // Com a API, só a página corrente; `totalRejeitadas` e `paginacao` dizem o resto.
  rejeitadas: LinhaRejeitada[];
  totalRejeitadas?: number;
  paginacao?: { pagina: number; paginas: number };
  // Endereço do CSV das linhas rejeitadas (só com a API).
  exportarHref?: string;
};

// ---- Simulação ---------------------------------------------------------------------------------

export type ItemSimulado = {
  itemId?: string;
  descricao: string;
  quantidade: string;
  valor: string;
  // `null`: código informado à mão (Simulação avulsa), sem Classificação do catálogo.
  estado: EstadoDoItem | null;
  origem?: Origem;
  cClassTrib: string;
  // Ausente quando o código foi informado à mão: a base legal vem da Classificação do Item.
  baseLegal?: BaseLegal;
  cbs: string;
  ibs: string;
  is: string;
  memoria: EtapaCalculo[];
};

export type Simulacao = {
  id: string;
  empresaId?: string;
  numero: string;
  criadaEm: string;
  dataOperacao: string;
  uf: string;
  municipio: string;
  versao: VersaoTabelas;
  salva: boolean;
  // A Simulação que esta refez, quando é uma Simulação refeita.
  originalId?: string;
  itens: ItemSimulado[];
  totais: { cbs: string; ibs: string; is: string; devido: string };
};

// A linha da lista de Simulações (S1): o que a lista mostra, sem a memória de cálculo.
export type ResumoDeSimulacao = {
  id: string;
  numero: string;
  dataOperacao: string;
  uf: string;
  totalItens: number;
  devido: string;
  versao: VersaoTabelas;
};

// ---- Tabelas e Versões -------------------------------------------------------------------------

export type NomeTabela = "ncm" | "nbs" | "cst" | "cclasstrib" | "aliquotas" | "fundamentacao-legal";

export type CodigoDaTabela = {
  tabela: NomeTabela;
  codigo: string;
  descricao: string;
  vigenteDesde: string;
  // Fim da vigência, quando existe (a Receita publica 9999-12-31 para "sem fim"; aqui vira ausente).
  vigenteAte?: string;
  baseLegal?: BaseLegalComTrecho;
  // Fundamentação legal como a Receita publica (texto), do cClassTrib.
  fundamentacaoLegal?: string;
  regras: { rotulo: string; valor: string }[];
  // cClassTrib vinculados a um NCM ou NBS, cada um com a sua fundamentação legal.
  classificacoes?: {
    codigo: string;
    descricao: string;
    situacaoCodigo: string;
    fundamentacaoLegal: string;
    vigenteDesde: string;
  }[];
  // Tabelas sem API: ids de exemplo. As que têm API trazem `historico`.
  versoesEmQueMuda: string[];
  historico?: MudancaNoHistorico[];
};

// Uma Versão em que o código muda, com o que mudou (a API, `GET /tabelas/{tabela}/{codigo}/historico`).
export type MudancaNoHistorico = {
  versao: VersaoListada;
  versaoAnteriorId: string;
  tipo: "acrescentado" | "removido" | "alterado";
  campos: { rotulo: string; antes: string | null; depois: string | null }[];
};

// A Versão como a API entrega: o que a consulta das tabelas precisa e mais nada.
export type VersaoListada = VersaoTabelas & {
  // Data civil ISO; `data` (de `VersaoTabelas`) já vem formatada para a tela.
  dataIso: string;
  vigente: boolean;
  codigoReceita?: string;
};

// Ainda ilustrativa (T6): o impacto nos Itens confirmados depende dos Itens, que ainda não têm API.
export type VersaoDasTabelas = VersaoListada & {
  resumo: { acrescentados: number; removidos: number; alterados: number };
  itensConfirmadosAfetados: number;
  empresasAfetadas: number;
};

export type MudancaDeCodigo = {
  tabela: NomeTabela;
  codigo: string;
  tipo: "acrescentado" | "removido" | "alterado";
  antes?: string;
  depois?: string;
};

export type ImpactoPorEmpresa = {
  empresaId: string;
  razaoSocial: string;
  cnpj: string;
  afetados: { itemId: string; descricao: string; cClassTrib: string; resumo: string }[];
};

// ---- Avisos ------------------------------------------------------------------------------------

export type TipoDeAviso = "versao" | "limite" | "pagamento" | "assinatura" | "auditoria";

export type Aviso = {
  id: string;
  tipo: TipoDeAviso;
  titulo: string;
  texto: string;
  em: string;
  lido: boolean;
  // Ausentes na API: sem link nem botão até a tela de destino ler da API.
  href?: string;
  acao?: string;
};

// ---- Conta, Plano e administração --------------------------------------------------------------

export type Conta = {
  email: string;
  nomeEscritorio: string;
  crc: string;
  aceiteTermosEm: string;
  provedores: { nome: string; ligado: boolean }[];
  dono: boolean;
};

export type EstadoDaAssinatura =
  | "gratuito"
  | "processando"
  | "pro-ativo"
  | "pro-cancelado"
  | "pagamento-pendente"
  | "conta-de-teste";

export type Assinatura = {
  plano: PlanoId;
  estado: EstadoDaAssinatura;
  proximaCobranca?: string;
  vigenteAte?: string;
  prazoDoPagamento?: string;
  concedidaEm?: string;
  fimDaConcessao?: string;
  motivoDaConcessao?: string;
};

export type Uso = {
  empresas: { usadas: number; limite: number | null };
  classificacoes: { usadas: number; limite: number | null };
  simulacoes: { usadas: number; limite: number | null };
  renovaEm: string;
};

export type ContaDoAdmin = {
  id: string;
  email: string;
  plano: PlanoId;
  origem: "assinatura" | "teste" | "nenhuma";
  criadaEm: string;
  usoDeIaNoMes: number;
  custoDeIaNoMes: string;
  limiteDeGasto: string;
  limiteAtingido: boolean;
};

// Linha do uso de IA (AD2): a API não entrega a data de criação, que só a lista de AD1 mostra.
export type ContaDeUso = Omit<ContaDoAdmin, "criadaEm">;

// Linha da lista de AD1: o que a API entrega. Uso e limite de gasto de IA são do AD2 e só existem nos
// protótipos.
export type ContaNaLista = Pick<ContaDoAdmin, "id" | "email" | "plano" | "origem" | "criadaEm"> &
  Partial<Omit<ContaDoAdmin, "id" | "email" | "plano" | "origem" | "criadaEm">>;

export type Concessao = {
  em: string;
  contaEmail: string;
  acao: "concedida" | "revogada";
  plano: PlanoId;
  motivo: string;
  por: string;
};

// ---- Transição da reforma (onda 2) -------------------------------------------------------------

export type CargaAtual = {
  // Percentuais do valor da operação, em texto decimal ("9.25"), informados pelo contador: o produto
  // nunca presume a carga dos tributos que serão extintos, porque ela depende do regime e da UF.
  federal: string;
  subnacional: string;
};

export type EntradaDeTransicao = {
  // Base de cada linha em texto decimal ("12000.00") e a redução que a Classificação dá, em %.
  linhas: { base: string; reducao?: string }[];
  ufDestino: string;
  cargaAtual?: CargaAtual;
  // Alíquota de referência do IBS de uma Versão anterior (Simulação feita nela); sem isto vale a
  // da Versão vigente para a UF.
  ibsReferencia?: string;
};

export type FaseDaTransicao = "teste" | "transicao" | "pleno";

export type AnoDaTransicao = {
  ano: number;
  fase: FaseDaTransicao;
  cbs: string;
  ibs: string;
  // Tributos atuais que ainda restam no ano (zero sem carga atual informada).
  federais: string;
  subnacionais: string;
  novos: string;
  total: string;
};

export type Transicao = {
  base: string;
  ufDestino: string;
  aliquotas: { cbs: string; ibs: string };
  cargaAtual?: CargaAtual;
  // O que a mesma base pagaria hoje, com a carga atual informada (o "antes").
  antes?: string;
  anos: AnoDaTransicao[];
};

export type ItemDoCenario = {
  itemId: string;
  descricao: string;
  estado: EstadoDoItem;
  cClassTrib: string;
  valorUnitario: string;
  quantidadeMensal: number;
};

export type Cenario = {
  id: string;
  empresaId: string;
  nome: string;
  ufDestino: string;
  itens: ItemDoCenario[];
  cargaAtual?: CargaAtual;
  versao: VersaoTabelas;
  atualizadoEm: string;
};

export type LinhaDaProjecao = ItemDoCenario & { base: string };

export type ProjecaoDaEmpresa = {
  ufDestino: string;
  cargaAtual?: CargaAtual;
  linhas: LinhaDaProjecao[];
  fora: { semClassificacao: number; semVolume: number };
  versao: VersaoTabelas;
  transicao: Transicao;
};
