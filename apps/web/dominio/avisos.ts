// Cliente da central de avisos (N1) na API. Só no servidor: depende da sessão da requisição. Cada resposta
// é validada pelo esquema do contrato. Os tipos do protótipo são traduzidos aqui: a API só tem os dois tipos
// de `TipoDeAvisoSchema`; os demais tipos do protótipo não têm aviso no backend.
import {
  type Aviso as AvisoDaApi,
  ContagemDeAvisosNaoLidosSchema,
  ListaDeAvisosSchema,
  type TipoDeAviso as TipoDeAvisoDaApi,
} from "@conferai/contratos";
import { chamar } from "./api";
import { dataCivilDe } from "./formatar";
import type { Aviso, TipoDeAviso } from "./tipos";

const TIPO_DA_API: Partial<Record<TipoDeAviso, TipoDeAvisoDaApi>> = {
  versao: "nova_versao_afeta_itens",
  auditoria: "tarefa_concluida",
};
const TIPO_DO_PROTOTIPO: Record<TipoDeAvisoDaApi, TipoDeAviso> = {
  nova_versao_afeta_itens: "versao",
  tarefa_concluida: "auditoria",
};

export const tipoDaApi = (tipo: string) => TIPO_DA_API[tipo as TipoDeAviso];

// `href` e `acao` ficam de fora: o aviso de versão só terá link quando a tela T6 de impacto ler da API.
export const paraAvisoDoPrototipo = (a: AvisoDaApi): Aviso => ({
  id: a.id,
  tipo: TIPO_DO_PROTOTIPO[a.tipo],
  titulo: a.titulo,
  texto: a.corpo,
  em: dataCivilDe(a.criadoEm),
  lido: a.lido,
});

// shortcut: só a primeira página (até 100 avisos), sem paginação na tela, até a Conta ter mais avisos que isso.
export const listarAvisos = (f: { tipo?: TipoDeAvisoDaApi; lidos?: "0" | "1" }) =>
  chamar(
    ListaDeAvisosSchema,
    "/avisos",
    { lidos: f.lidos, tipo: f.tipo, tamanhoPagina: 100 },
    { sessao: true },
  ).then((lista) => lista.avisos);

export const contarNaoLidos = () =>
  chamar(
    ContagemDeAvisosNaoLidosSchema,
    "/avisos/nao-lidos/contagem",
    {},
    { sessao: "opcional" },
  ).then((c) => c.total);

export const marcarTodosLidos = () =>
  chamar(
    { parse: () => undefined },
    "/avisos/marcar-todos-lidos",
    {},
    { sessao: true, metodo: "POST" },
  );
