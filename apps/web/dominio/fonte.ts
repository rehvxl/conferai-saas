// A única porta de dados das telas. Hoje lê `fixtures.ts`; cada função vira uma chamada ao cliente
// tipado da API (gerado dos contratos Zod) no ticket de integração, mantendo assinatura e retorno, e as
// telas não mudam. Tudo é assíncrono de propósito: é o formato que a API terá.
import { limparCnpj, problemaDoCnpj } from "../componentes/ui/cnpj";
import { apiIntegrada } from "./api";
import {
  assinaturas,
  avisos,
  cargaAtualDaSimulacao,
  cargaAtualPadrao,
  cenarioNovo,
  cenarios,
  cnpjsDeExemplo,
  codigosDaTabela,
  concessoes,
  conta,
  contasDoAdmin,
  empresas,
  HOJE,
  impactoDaVersao,
  importacoes,
  itensDaEmpresa,
  itensParaCenario,
  limiteDeGastoPadrao,
  linhasDaProjecao,
  simulacaoDaVersaoVigente,
  simulacoes,
  tabelasDisponiveis,
  ULTIMA_SINCRONIZACAO,
  usoGratuitoAcimaDoLimite,
  usoGratuitoNoLimite,
  usoPro,
  versaoVigente,
  versoes,
} from "./fixtures";
import {
  contarAvisosNaoLidosDaApi,
  listarAvisosDaApi,
  listarEmpresasDaApi,
  listarEmpresasRecentesDaApi,
  listarItensDaApi,
  obterEmpresaDaApi,
  obterImportacaoDaApi,
  obterItemDaApi,
  obterUsoDeIaDaApi,
} from "./fonte-api";
import {
  itensParaSimularDaApi,
  listarSimulacoesDaApi,
  obterSimulacaoDaApi,
} from "./fonte-simulacao";
import { calcularTransicao, entradaDaSimulacao, entradaDoCenario } from "./projecao";
import {
  type Assinatura,
  type Cenario,
  type ContaDoAdmin,
  type ContagemPorEstado,
  type EmpresaAtendida,
  estadoDoItem,
  type ImportacaoDeItens,
  type Item,
  type NomeTabela,
  type ProjecaoDaEmpresa,
  type ResultadoConsultaCnpj,
  type ResumoDeSimulacao,
  type Simulacao,
  type Transicao,
  type Uso,
  type VersaoDasTabelas,
} from "./tipos";

export const TAMANHO_DA_PAGINA = 20;

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const paginar = <T>(xs: T[], pagina: number, tamanho = TAMANHO_DA_PAGINA) => ({
  linhas: xs.slice((pagina - 1) * tamanho, pagina * tamanho),
  total: xs.length,
  pagina,
  paginas: Math.max(1, Math.ceil(xs.length / tamanho)),
});
export type Pagina<T> = ReturnType<typeof paginar<T>>;

// ---- Conta e Plano -----------------------------------------------------------------------------

export const obterConta = async () => conta;
export const dataDeHoje = async () => HOJE;
export const ultimaSincronizacaoDasTabelas = async () => ULTIMA_SINCRONIZACAO;

export const obterAssinatura = async (estado: string): Promise<Assinatura> =>
  assinaturas[estado] ?? (assinaturas["pro-ativo"] as Assinatura);

export const obterUso = async (estado: string): Promise<Uso> =>
  estado === "gratuito-acima-do-limite"
    ? usoGratuitoAcimaDoLimite
    : estado === "gratuito" || estado === "processando"
      ? usoGratuitoNoLimite
      : usoPro;

// ---- Empresas atendidas ------------------------------------------------------------------------

// Com `API_URL` as Empresas atendidas vêm da API (da Conta da sessão); sem ela, dos dados ilustrativos.
// `opcional`: o shell do painel também serve telas sem sessão, onde a carteira só fica vazia.
export const listarEmpresasRecentes = async (opcional = false): Promise<EmpresaAtendida[]> =>
  apiIntegrada()
    ? listarEmpresasRecentesDaApi(opcional)
    : [...empresas].sort((a, b) => Number(a.arquivada) - Number(b.arquivada));

export const obterEmpresa = async (id: string) =>
  apiIntegrada() ? obterEmpresaDaApi(id) : (empresas.find((e) => e.id === id) ?? null);

export type FiltroDeEmpresas = {
  q?: string;
  situacao?: "ativas" | "arquivadas";
  regime?: string;
  ordem?: "razao" | "regime" | "pendencias";
  pagina?: number;
};

export const listarEmpresas = async (f: FiltroDeEmpresas) => {
  if (apiIntegrada()) return listarEmpresasDaApi(f, TAMANHO_DA_PAGINA);
  const q = sem((f.q ?? "").trim());
  const digitos = limparCnpj(f.q ?? "");
  const achadas = empresas
    .filter((e) => e.arquivada === (f.situacao === "arquivadas"))
    .filter((e) => !f.regime || e.regime === f.regime)
    .filter(
      (e) =>
        !q ||
        sem(`${e.razaoSocial} ${e.nomeFantasia}`).includes(q) ||
        (digitos.length >= 3 && limparCnpj(e.cnpj).includes(digitos)),
    );
  const pendentes = (e: EmpresaAtendida) =>
    e.pendencias.semClassificacao + e.pendencias.sugeridas + e.pendencias.afetadosPorVersao;
  achadas.sort((a, b) =>
    f.ordem === "regime"
      ? a.regime.localeCompare(b.regime)
      : f.ordem === "pendencias"
        ? pendentes(b) - pendentes(a)
        : a.razaoSocial.localeCompare(b.razaoSocial),
  );
  return paginar(achadas, f.pagina ?? 1);
};

export const consultarCnpj = async (cnpj: string): Promise<ResultadoConsultaCnpj> => {
  const limpo = limparCnpj(cnpj);
  if (problemaDoCnpj(limpo) !== null) return { tipo: "nao-encontrado" };
  const dados = {
    razaoSocial: "Exemplo 09 Comércio Atacadista Ltda",
    nomeFantasia: "Exemplo 09 Atacado",
    cnae: "4691-5/00",
    municipio: "Ribeirão Preto",
    uf: "SP",
    regime: "Lucro Presumido",
    situacaoCadastral: "ativa" as const,
  };
  if (limpo === limparCnpj(cnpjsDeExemplo.baixado)) {
    return { tipo: "baixado", dados: { ...dados, situacaoCadastral: "baixada" } };
  }
  return { tipo: "ok", dados };
};

// ---- Itens -------------------------------------------------------------------------------------

export type FiltroDeItens = {
  q?: string;
  estado?: string[];
  afetadosPor?: string;
  ordem?: string;
  pagina?: number;
};

export const contarItens = (itens: Item[]): ContagemPorEstado => {
  const c: ContagemPorEstado = {
    todos: itens.length,
    semClassificacao: 0,
    sugeridas: 0,
    aRevisar: 0,
    confirmadas: 0,
    afetadosPorVersao: 0,
  };
  for (const i of itens) {
    const e = estadoDoItem(i);
    if (e === "sem-classificacao") c.semClassificacao++;
    if (e === "sugerida" || e === "a-revisar") c.sugeridas++;
    if (e === "a-revisar") c.aRevisar++;
    if (e === "confirmada") c.confirmadas++;
    if (i.afetadoPorVersaoId) c.afetadosPorVersao++;
  }
  return c;
};

// `estado` combina por "ou" e `a-revisar` é subconjunto de `sugerida` (D5): pedir "sugerida" traz as duas.
export const listarItens = async (empresaId: string, f: FiltroDeItens) => {
  // O filtro da tela é uma lista, mas a tela só liga um estado por vez (o `ou` é do protótipo).
  if (apiIntegrada())
    return listarItensDaApi(
      empresaId,
      { ...f, estado: f.estado?.length === 1 ? f.estado[0] : undefined },
      TAMANHO_DA_PAGINA,
    );
  const todos = itensDaEmpresa(empresaId);
  const q = sem((f.q ?? "").trim());
  const estados = f.estado ?? [];
  const filtrados = todos
    .filter((i) => !q || sem(`${i.descricao} ${i.codigoInformado ?? ""}`).includes(q))
    .filter((i) => {
      if (!estados.length) return true;
      const e = estadoDoItem(i);
      return estados.includes(e) || (e === "a-revisar" && estados.includes("sugerida"));
    })
    .filter((i) => !f.afetadosPor || i.afetadoPorVersaoId === f.afetadosPor);
  const campo = f.ordem?.replace("-", "") ?? "descricao";
  const sentido = f.ordem?.startsWith("-") ? -1 : 1;
  filtrados.sort(
    (a, b) =>
      sentido *
      (campo === "estado"
        ? estadoDoItem(a).localeCompare(estadoDoItem(b))
        : campo === "codigo"
          ? (a.codigoInformado ?? "").localeCompare(b.codigoInformado ?? "")
          : a.descricao.localeCompare(b.descricao)),
  );
  return { ...paginar(filtrados, f.pagina ?? 1), contagens: contarItens(todos) };
};

export const obterItem = async (empresaId: string, itemId: string) =>
  apiIntegrada()
    ? obterItemDaApi(empresaId, itemId)
    : (itensDaEmpresa(empresaId).find((i) => i.id === itemId) ?? null);

export const obterImportacao = async (
  id: string,
  empresaId: string,
  f: { pagina?: number } = {},
): Promise<ImportacaoDeItens | null> =>
  apiIntegrada()
    ? obterImportacaoDaApi(empresaId, id, f, TAMANHO_DA_PAGINA)
    : (importacoes.find((i) => i.id === id) ?? null);

// ---- Simulações --------------------------------------------------------------------------------

export const listarSimulacoes = async (
  empresaId: string,
  f: { q?: string; desatualizadas?: boolean; pagina?: number },
): Promise<Pagina<ResumoDeSimulacao> & { totalSalvas: number }> => {
  if (apiIntegrada()) return listarSimulacoesDaApi(empresaId, f, TAMANHO_DA_PAGINA);
  const q = sem((f.q ?? "").trim());
  const todas = simulacoes.filter((s) => s.empresaId === empresaId);
  const lista = todas
    .filter((s) => !f.desatualizadas || s.versao.id !== versaoVigente.id)
    .filter(
      (s) =>
        !q || s.numero.includes(q) || sem(s.itens.map((i) => i.descricao).join(" ")).includes(q),
    )
    .map((s) => ({
      id: s.id,
      numero: s.numero,
      dataOperacao: s.dataOperacao,
      uf: s.uf,
      totalItens: s.itens.length,
      devido: s.totais.devido,
      versao: s.versao,
    }));
  return { ...paginar(lista, f.pagina ?? 1), totalSalvas: todas.length };
};

// Com a API, a Simulação avulsa não é gravada: não há o que ler dela.
export const obterSimulacao = async (
  empresaId: string | undefined,
  id: string,
): Promise<Simulacao | null> => {
  if (apiIntegrada()) return empresaId ? obterSimulacaoDaApi(empresaId, id) : null;
  return (
    simulacoes.find((s) => s.empresaId === empresaId && (s.id === id || s.numero === id)) ??
    (id === "avulsa" ? (simulacoes.find((s) => s.id === "s_avulsa") ?? null) : null)
  );
};

export const refazerComVersaoVigente = async (s: Simulacao) => simulacaoDaVersaoVigente(s);

export const itensParaSimular = async (empresaId: string) =>
  apiIntegrada()
    ? itensParaSimularDaApi(empresaId)
    : itensDaEmpresa(empresaId)
        .filter((i) => i.classificacao)
        .slice(0, 12);

// ---- Tabelas e Versões -------------------------------------------------------------------------

export const listarTabelas = async () => tabelasDisponiveis;
export const listarVersoes = async (): Promise<VersaoDasTabelas[]> => versoes;
export const obterVersao = async (id: string) => versoes.find((v) => v.id === id) ?? null;

// Data consultada resolve para a Versão vigente nela (D4); `null` quando antes da primeira Versão.
export const versaoVigenteEm = async (dataIso: string) =>
  versoes.find((v) => v.dataIso <= dataIso) ?? null;
export const intervaloDasVersoes = async () => ({
  de: (versoes.at(-1) as VersaoDasTabelas).dataIso,
  ate: HOJE,
});

export const consultarTabela = async (tabela: NomeTabela, f: { q?: string; pagina?: number }) => {
  const q = sem((f.q ?? "").trim());
  const todos = codigosDaTabela(tabela).filter(
    (c) => !q || sem(`${c.codigo} ${c.descricao}`).includes(q),
  );
  return paginar(todos, f.pagina ?? 1);
};
export const obterCodigo = async (tabela: NomeTabela, codigo: string) =>
  codigosDaTabela(tabela).find((c) => c.codigo === codigo) ?? null;

export const obterImpacto = async (versaoId: string) => impactoDaVersao(versaoId);

// ---- Avisos e administração --------------------------------------------------------------------

export const listarAvisos = async (f: { tipo?: string; lidos?: "0" | "1" }) =>
  apiIntegrada()
    ? listarAvisosDaApi(f)
    : avisos
        .filter((a) => !f.tipo || a.tipo === f.tipo)
        .filter((a) => !f.lidos || a.lido === (f.lidos === "1"));
export const contarAvisosNaoLidos = async () =>
  apiIntegrada() ? contarAvisosNaoLidosDaApi() : avisos.filter((a) => !a.lido).length;

export const listarContasDoAdmin = async (f: {
  q?: string;
  plano?: string[];
  origem?: string[];
  pagina?: number;
}) => {
  const q = sem((f.q ?? "").trim());
  const lista: ContaDoAdmin[] = contasDoAdmin
    .filter((c) => !q || sem(c.email).includes(q))
    .filter((c) => !f.plano?.length || f.plano.includes(c.plano))
    .filter((c) => !f.origem?.length || f.origem.includes(c.origem));
  return paginar(lista, f.pagina ?? 1, 10);
};
export const listarConcessoes = async () => concessoes;
export const obterLimiteDeGastoPadrao = async () => limiteDeGastoPadrao;
export const todasAsContasDoAdmin = async () => contasDoAdmin;

// AD2 (uso e custo de IA): com `API_URL` a API ordena, pagina e soma; sem ela, os dados ilustrativos.
export const obterUsoDeIa = async (f: { pagina: number; ordem: "uso" | "custo" }) => {
  if (apiIntegrada()) {
    // A API não expõe o limite padrão do Plano: a seção do protótipo que o edita não aparece.
    return { ...(await obterUsoDeIaDaApi(f)), limitePadrao: undefined };
  }
  const todas = await todasAsContasDoAdmin();
  const ordenadas = [...todas].sort((a, b) =>
    f.ordem === "custo"
      ? Number(b.custoDeIaNoMes) - Number(a.custoDeIaNoMes)
      : b.usoDeIaNoMes - a.usoDeIaNoMes,
  );
  const tamanho = 10;
  return {
    porPlano: {
      gratuito: todas.filter((c) => c.plano === "gratuito").length,
      proAssinatura: todas.filter((c) => c.plano === "pro" && c.origem === "assinatura").length,
      proTeste: todas.filter((c) => c.plano === "pro" && c.origem === "teste").length,
    },
    contas: {
      linhas: ordenadas.slice((f.pagina - 1) * tamanho, f.pagina * tamanho),
      total: todas.length,
      pagina: f.pagina,
      paginas: Math.max(1, Math.ceil(ordenadas.length / tamanho)),
    },
    limitePadrao: await obterLimiteDeGastoPadrao(),
  };
};

// ---- Transição da reforma (onda 2) -------------------------------------------------------------

export const listarCenarios = async (empresaId: string): Promise<Cenario[]> =>
  cenarios.filter((c) => c.empresaId === empresaId);

export const obterCenario = async (empresaId: string, id: string): Promise<Cenario | null> =>
  id === "novo"
    ? cenarioNovo(empresaId, (await obterEmpresa(empresaId))?.uf ?? "SP")
    : (cenarios.find((c) => c.empresaId === empresaId && c.id === id) ?? null);

export const itensDoCatalogoParaCenario = async (empresaId: string) => itensParaCenario(empresaId);

export const projetarCenario = async (c: Cenario): Promise<Transicao> =>
  calcularTransicao(entradaDoCenario(c));

// R1: a operação da Simulação repetida em cada ano; a carga atual é a que o contador informou.
export const obterTransicaoDaSimulacao = async (s: Simulacao): Promise<Transicao> =>
  calcularTransicao(entradaDaSimulacao(s, cargaAtualDaSimulacao[s.id]));

export const obterCargaAtualDaSimulacao = async (s: Simulacao) => cargaAtualDaSimulacao[s.id];

// R5: o catálogo da Empresa atendida com os volumes informados.
export const obterProjecaoDaEmpresa = async (empresaId: string): Promise<ProjecaoDaEmpresa> => {
  const empresa = await obterEmpresa(empresaId);
  const { linhas, fora } = linhasDaProjecao(empresaId);
  const ufDestino = empresa?.uf ?? "SP";
  const cargaAtual = cargaAtualPadrao;
  return {
    ufDestino,
    cargaAtual,
    linhas,
    fora,
    versao: { id: versaoVigente.id, data: versaoVigente.data },
    transicao: calcularTransicao(entradaDoCenario({ itens: linhas, ufDestino, cargaAtual })),
  };
};

export * from "./fonte-auditoria";
