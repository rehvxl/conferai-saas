// Cliente tipado da API. Cada chamada valida a resposta com o esquema Zod do pacote de contratos (a fonte
// única da verdade), então o tipo devolvido é o do contrato e uma resposta fora dele vira erro, não dado
// torto na tela. Só roda no servidor do Next: o endereço da API não vai para o navegador.

import type {
  AcaoDaSessaoSimulada,
  AcaoDoPainelSimulado,
  AutorizarGoogleSimulado,
  ClassificacaoAvulsaEntrada,
  EntradaSimulacao,
  Problema,
  SimulacaoSimplesEntrada,
} from "@conferai/contratos";
import {
  CClassTribDetalheSchema,
  ClassificacaoAvulsaSchema,
  ClassificacaoSchema,
  ClassificacaoSimplesDetalheSchema,
  ComparacaoSimulacaoSchema,
  ContaDoAdminSchema,
  ContagensDaContaSchema,
  ContaSchema,
  DadosPublicosDoCnpjSchema,
  DiferencasEntreVersoesSchema,
  EmpresaAtendidaSchema,
  EstadoDaSincronizacaoSchema,
  HistoricoDeConcessoesSchema,
  HistoricoDoCodigoSchema,
  ImportacaoSchema,
  IniciarClassificarTodosSchema,
  ItemSchema,
  ListaAtividadesSimplesSchema,
  ListaCClassTribSchema,
  ListaCstSchema,
  ListaDeContasDoAdminSchema,
  ListaDeEmpresasAtendidasSchema,
  ListaDeItensSchema,
  ListaNbsSchema,
  ListaNcmSchema,
  ListaSimulacoesSchema,
  ListaVersoesTabelasSchema,
  NbsDetalheSchema,
  NcmDetalheSchema,
  PlanoDaContaSchema,
  PreviaDaPlanilhaSchema,
  ProblemaSchema,
  ResultadoDaImportacaoSchema,
  RetornoSimuladoSchema,
  SessaoExternaSchema,
  SessaoStripeSimuladaSchema,
  SimulacaoSchema,
  SimulacaoSimplesSchema,
  TarefaClassificarTodosSchema,
} from "@conferai/contratos";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

// Modo integrado das telas de Conta e Plano: com `API_URL` definida elas leem da API; sem ela valem os dados
// ilustrativos dos protótipos (`dominio/fixtures.ts`).
export const apiIntegrada = () => Boolean(process.env.API_URL);

export type Consulta = {
  busca?: string;
  pagina?: number;
  tamanhoPagina?: number;
  versaoId?: string;
  em?: string;
};

// `codigo` é o código estável do erro RFC 9457 (ex.: `codigo_tabela_nao_encontrado`); 0 e
// `api_indisponivel` quando a API nem respondeu. `titulo` é o texto em português do erro.
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    readonly titulo = "",
    // Erros do cálculo quando a API recusa uma Simulação (422), um por regra violada.
    readonly erros: NonNullable<Problema["erros"]> = [],
    // Campos inválidos de um 400, com a mensagem em português.
    readonly campos: { caminho: string; mensagem: string }[] = [],
  ) {
    super(`API respondeu ${status} (${codigo})`);
  }
}

const TEMPO_MAXIMO_MS = 10_000;

type Parametros = Record<string, string | number | undefined>;
// `sessao`: chamada em nome da Conta logada (cookie do navegador e origem da web, que a API exige em
// escrita). Sem sessão a Conta vai para o login, salvo `"opcional"` (o shell do painel também serve as
// telas públicas, como as tabelas: sem sessão ele só fica sem os dados da Conta); "não encontrado" numa
// leitura vira o 404 da página.
type Opcoes = {
  sessao?: boolean | "opcional";
  metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  // `FormData` segue como multipart (envio de planilha); qualquer outro valor vai como JSON.
  corpo?: unknown;
};

export const chamar = async <T>(
  esquema: { parse: (dado: unknown) => T },
  caminho: string,
  consulta: Parametros = {},
  { sessao = false, metodo = "GET", corpo }: Opcoes = {},
): Promise<T> => {
  const url = new URL(caminho, process.env.API_URL ?? "http://localhost:3001");
  for (const [chave, valor] of Object.entries(consulta)) {
    if (valor !== undefined && valor !== "") url.searchParams.set(chave, String(valor));
  }
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      cache: "no-store",
      headers: {
        accept: "application/json",
        ...(corpo !== undefined &&
          !(corpo instanceof FormData) && { "content-type": "application/json" }),
        ...(sessao && {
          cookie: (await cookies()).toString(),
          origin: process.env.WEB_URL ?? "http://localhost:3000",
        }),
      },
      ...(corpo !== undefined && {
        body: corpo instanceof FormData ? corpo : JSON.stringify(corpo),
      }),
      signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
    });
  } catch {
    throw new ErroDaApi(0, "api_indisponivel");
  }
  if (sessao === true && resposta.status === 401) redirect("/entrar");
  if (sessao && resposta.status === 404 && metodo === "GET") notFound();
  if (!resposta.ok) {
    const problema = ProblemaSchema.safeParse(await resposta.json().catch(() => null));
    throw new ErroDaApi(
      resposta.status,
      problema.success ? problema.data.codigo : "erro_da_api",
      problema.success ? problema.data.title : "",
      problema.success ? problema.data.erros : undefined,
      problema.success ? problema.data.campos : [],
    );
  }
  const csv = resposta.headers.get("content-type")?.startsWith("text/csv");
  return esquema.parse(
    resposta.status === 204 ? null : csv ? await resposta.text() : await resposta.json(),
  );
};

// Arquivo exportado pela API (PDF, planilha, CSV), com a sessão da Conta. `null`: a Simulação não existe ou é de
// outra Conta.
export const baixarExportacao = async (simulacaoId: string, formato: "pdf" | "xlsx" | "csv") => {
  let resposta: Response;
  try {
    resposta = await fetch(
      new URL(
        `/simulacoes/${encodeURIComponent(simulacaoId)}/exportar.${formato}`,
        process.env.API_URL ?? "http://localhost:3001",
      ),
      {
        cache: "no-store",
        headers: { cookie: (await cookies()).toString() },
        signal: AbortSignal.timeout(30_000),
      },
    );
  } catch {
    throw new ErroDaApi(0, "api_indisponivel");
  }
  if (resposta.status === 401) redirect("/entrar");
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new ErroDaApi(resposta.status, "erro_da_api");
  return {
    corpo: await resposta.arrayBuffer(),
    tipo: resposta.headers.get("content-type") ?? "application/octet-stream",
    disposicao: resposta.headers.get("content-disposition") ?? "attachment",
  };
};

const pegar = <T>(esquema: { parse: (dado: unknown) => T }, caminho: string, consulta?: Consulta) =>
  chamar(esquema, caminho, consulta);

const daConta = { sessao: true } as const;
const daContaSeHouver = { sessao: "opcional" } as const;

const seg = encodeURIComponent;

type DadosDaEmpresa = {
  razaoSocial: string;
  nomeFantasia: string;
  cnae: string;
  municipio: string;
  uf: string;
  regime: string;
};

const caminhoDaClassificacao = (empresaId: string, id: string) =>
  `/empresas-atendidas/${seg(empresaId)}/itens/${seg(id)}/classificacao`;

type DadosDoItem = { descricao: string; tipo: string; codigo: string | null; unidade: string };

export const api = {
  versoes: () => pegar(ListaVersoesTabelasSchema, "/tabelas/versoes"),
  ncm: (c: Consulta) => pegar(ListaNcmSchema, "/tabelas/ncm", c),
  ncmDetalhe: (codigo: string, c: Consulta) =>
    pegar(NcmDetalheSchema, `/tabelas/ncm/${seg(codigo)}`, c),
  nbs: (c: Consulta) => pegar(ListaNbsSchema, "/tabelas/nbs", c),
  nbsDetalhe: (codigo: string, c: Consulta) =>
    pegar(NbsDetalheSchema, `/tabelas/nbs/${seg(codigo)}`, c),
  cst: (c: Consulta) => pegar(ListaCstSchema, "/tabelas/cst", c),
  cClassTrib: (c: Consulta) => pegar(ListaCClassTribSchema, "/tabelas/c-class-trib", c),
  cClassTribDetalhe: (codigo: string, c: Consulta) =>
    pegar(CClassTribDetalheSchema, `/tabelas/c-class-trib/${seg(codigo)}`, c),
  diferencas: (de: string, para: string) =>
    chamar(DiferencasEntreVersoesSchema, "/tabelas/diferencas", { de, para }),
  historicoDoCodigo: (tabela: "ncm" | "nbs" | "c-class-trib", codigo: string) =>
    pegar(HistoricoDoCodigoSchema, `/tabelas/${tabela}/${seg(codigo)}/historico`),
  sincronizacao: () => pegar(EstadoDaSincronizacaoSchema, "/tabelas/sincronizacao"),
  // Simples Nacional (T7): consultas públicas, como as das tabelas, e a Simulação de CBS e IBS.
  atividadesSimples: (c: Parametros) =>
    chamar(ListaAtividadesSimplesSchema, "/simples-nacional/atividades", c),
  classificacaoSimples: (codigo: string, c: Parametros) =>
    chamar(ClassificacaoSimplesDetalheSchema, `/simples-nacional/classificacoes/${seg(codigo)}`, c),
  simularSimples: (corpo: SimulacaoSimplesEntrada, c: Parametros) =>
    chamar(SimulacaoSimplesSchema, "/simples-nacional/simulacoes", c, { metodo: "POST", corpo }),
  // Telas de Conta e Plano (com sessão).
  eu: (opcional = false) =>
    chamar(ContaSchema, "/contas/eu", {}, opcional ? daContaSeHouver : daConta),
  meuPlano: (opcional = false) =>
    chamar(PlanoDaContaSchema, "/contas/eu/plano", {}, opcional ? daContaSeHouver : daConta),
  // Assinatura do Pro: o Stripe devolve o endereço da página (checkout ou portal) para onde levar o contador.
  iniciarCheckout: () =>
    chamar(
      SessaoExternaSchema,
      "/contas/eu/assinatura/checkout",
      {},
      { ...daConta, metodo: "POST" },
    ),
  abrirPortal: () =>
    chamar(SessaoExternaSchema, "/contas/eu/assinatura/portal", {}, { ...daConta, metodo: "POST" }),
  contasDoAdmin: (c: Parametros) => chamar(ListaDeContasDoAdminSchema, "/admin/contas", c, daConta),
  historicoDeConcessoes: () =>
    chamar(HistoricoDeConcessoesSchema, "/admin/concessoes", {}, daConta),
  conceder: (contaId: string, corpo: { plano: "pro"; motivo: string; fimEm?: string }) =>
    chamar(
      ContaDoAdminSchema,
      `/admin/contas/${seg(contaId)}/plano`,
      {},
      {
        ...daConta,
        metodo: "POST",
        corpo,
      },
    ),
  revogar: (contaId: string, motivo: string) =>
    chamar(
      ContaDoAdminSchema,
      `/admin/contas/${seg(contaId)}/plano/revogar`,
      {},
      {
        ...daConta,
        metodo: "POST",
        corpo: { motivo },
      },
    ),
  // Empresas atendidas (E1 a E4). O CNPJ só viaja no corpo; as rotas usam o id opaco.
  empresas: (c: Parametros, opcional = false) =>
    chamar(
      ListaDeEmpresasAtendidasSchema,
      "/empresas-atendidas",
      c,
      opcional ? daContaSeHouver : daConta,
    ),
  empresa: (id: string) =>
    chamar(EmpresaAtendidaSchema, `/empresas-atendidas/${seg(id)}`, {}, daConta),
  consultarCnpj: (cnpj: string) =>
    chamar(
      DadosPublicosDoCnpjSchema,
      "/empresas-atendidas/consulta-cnpj",
      {},
      {
        ...daConta,
        metodo: "POST",
        corpo: { cnpj },
      },
    ),
  cadastrarEmpresa: (corpo: DadosDaEmpresa & { cnpj: string }) =>
    chamar(EmpresaAtendidaSchema, "/empresas-atendidas", {}, { ...daConta, metodo: "POST", corpo }),
  editarEmpresa: (id: string, corpo: Partial<DadosDaEmpresa> & { arquivada?: boolean }) =>
    chamar(
      EmpresaAtendidaSchema,
      `/empresas-atendidas/${seg(id)}`,
      {},
      { ...daConta, metodo: "PATCH", corpo },
    ),
  // Itens do catálogo (I1 a I3) e as contagens por Empresa atendida.
  contagensDeItens: () => chamar(ContagensDaContaSchema, "/itens/contagens", {}, daConta),
  itens: (empresaId: string, c: Parametros) =>
    chamar(ListaDeItensSchema, `/empresas-atendidas/${seg(empresaId)}/itens`, c, daConta),
  item: (empresaId: string, id: string) =>
    chamar(ItemSchema, `/empresas-atendidas/${seg(empresaId)}/itens/${seg(id)}`, {}, daConta),
  cadastrarItem: (empresaId: string, corpo: DadosDoItem) =>
    chamar(
      ItemSchema,
      `/empresas-atendidas/${seg(empresaId)}/itens`,
      {},
      { ...daConta, metodo: "POST", corpo },
    ),
  editarItem: (empresaId: string, id: string, corpo: Partial<DadosDoItem>) =>
    chamar(
      ItemSchema,
      `/empresas-atendidas/${seg(empresaId)}/itens/${seg(id)}`,
      {},
      { ...daConta, metodo: "PATCH", corpo },
    ),
  // Classificação do Item (I1, I2): lê, pede e age; cada ato devolve a Classificação com o histórico.
  classificacao: (empresaId: string, id: string) =>
    chamar(ClassificacaoSchema, caminhoDaClassificacao(empresaId, id), {}, daConta),
  agirNaClassificacao: (
    empresaId: string,
    id: string,
    acao: "" | "confirmar" | "reabrir" | "corrigir" | "revisar",
    corpo?: { cClassTrib: string },
  ) =>
    chamar(
      ClassificacaoSchema,
      `${caminhoDaClassificacao(empresaId, id)}${acao && `/${acao}`}`,
      {},
      { ...daConta, metodo: "POST", ...(corpo && { corpo }) },
    ),
  // Classificar todos os Itens sem Classificação (I1, 7.3): job no worker; o POST devolve o id da tarefa e a
  // consulta traz o progresso. A consulta avulsa (I6) não grava Item nem histórico, mas consome o Plano.
  iniciarClassificarTodos: (empresaId: string) =>
    chamar(
      IniciarClassificarTodosSchema,
      `/empresas-atendidas/${seg(empresaId)}/classificacoes/classificar-todos`,
      {},
      { ...daConta, metodo: "POST" },
    ),
  tarefaClassificarTodos: (empresaId: string, tarefaId: string) =>
    chamar(
      TarefaClassificarTodosSchema,
      `/empresas-atendidas/${seg(empresaId)}/classificacoes/classificar-todos/${seg(tarefaId)}`,
      {},
      daConta,
    ),
  classificacaoAvulsa: (corpo: ClassificacaoAvulsaEntrada) =>
    chamar(
      ClassificacaoAvulsaSchema,
      "/classificacoes/avulsa",
      {},
      { ...daConta, metodo: "POST", corpo },
    ),
  excluirItem: (empresaId: string, id: string) =>
    chamar(
      { parse: () => undefined },
      `/empresas-atendidas/${seg(empresaId)}/itens/${seg(id)}`,
      {},
      { ...daConta, metodo: "DELETE" },
    ),
  // Importação de Itens por planilha (I4 e I5). O arquivo vai à API duas vezes: na prévia e na importação.
  previaDaPlanilha: (empresaId: string, corpo: FormData) =>
    chamar(
      PreviaDaPlanilhaSchema,
      `/empresas-atendidas/${seg(empresaId)}/importacoes/previa`,
      {},
      { ...daConta, metodo: "POST", corpo },
    ),
  importarPlanilha: (empresaId: string, corpo: FormData) =>
    chamar(
      ImportacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/importacoes`,
      {},
      { ...daConta, metodo: "POST", corpo },
    ),
  importacao: (empresaId: string, id: string, c: Parametros) =>
    chamar(
      ResultadoDaImportacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/importacoes/${seg(id)}`,
      c,
      daConta,
    ),
  linhasRejeitadasEmCsv: (empresaId: string, id: string) =>
    chamar(
      { parse: (d: unknown) => String(d) },
      `/empresas-atendidas/${seg(empresaId)}/importacoes/${seg(id)}/rejeitadas.csv`,
      {},
      daConta,
    ),
  // Simulações (S1 a S5): gravadas na Empresa atendida ou avulsas; nenhuma rota altera uma gravada.
  simulacoes: (empresaId: string, c: Parametros) =>
    chamar(ListaSimulacoesSchema, `/empresas-atendidas/${seg(empresaId)}/simulacoes`, c, daConta),
  simulacao: (empresaId: string, id: string) =>
    chamar(
      SimulacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/simulacoes/${seg(id)}`,
      {},
      daConta,
    ),
  criarSimulacao: (empresaId: string, corpo: EntradaSimulacao) =>
    chamar(
      SimulacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/simulacoes`,
      {},
      { ...daConta, metodo: "POST", corpo },
    ),
  salvarSimulacaoAvulsa: (empresaId: string, simulacaoAvulsaId: string) =>
    chamar(
      SimulacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/simulacoes/da-avulsa`,
      {},
      { ...daConta, metodo: "POST", corpo: { simulacaoAvulsaId } },
    ),
  simularAvulsa: (corpo: EntradaSimulacao) =>
    chamar(SimulacaoSchema, "/simulacoes/avulsas", {}, { ...daConta, metodo: "POST", corpo }),
  refazerSimulacao: (empresaId: string, id: string) =>
    chamar(
      ComparacaoSimulacaoSchema,
      `/empresas-atendidas/${seg(empresaId)}/simulacoes/${seg(id)}/refazer`,
      {},
      { ...daConta, metodo: "POST" },
    ),
};

// Telas do modo `PROVEDORES_SIMULADOS` (só em desenvolvimento): a API só tem estas rotas com o modo ligado.
export const simulados = {
  autorizarGoogle: (corpo: AutorizarGoogleSimulado) =>
    chamar(RetornoSimuladoSchema, "/simulado/google/autorizar", {}, { metodo: "POST", corpo }),
  sessaoStripe: (id: string) =>
    chamar(SessaoStripeSimuladaSchema, `/simulado/stripe/sessoes/${seg(id)}`),
  agirNaSessao: (id: string, acao: AcaoDaSessaoSimulada) =>
    chamar(
      RetornoSimuladoSchema,
      `/simulado/stripe/sessoes/${seg(id)}/${acao}`,
      {},
      { metodo: "POST" },
    ),
  agirNaAssinatura: (acao: AcaoDoPainelSimulado) =>
    chamar(
      { parse: () => undefined },
      `/simulado/stripe/assinatura/${acao}`,
      {},
      { ...daConta, metodo: "POST" },
    ),
};
