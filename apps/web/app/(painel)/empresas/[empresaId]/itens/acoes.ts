"use server";

import type { TarefaClassificarTodos } from "@conferai/contratos";
import { revalidatePath } from "next/cache";
import { api, apiIntegrada } from "../../../../../dominio/api";
import { falha, type ResultadoDaAcao } from "../../../../../dominio/resultado-da-acao";

// Escritas de I1 a I3. Com `API_URL` vão à API (que valida o NCM ou NBS, isola por Conta e recusa Empresa
// arquivada); sem ela os protótipos seguem com dados ilustrativos. Descrição de Item nunca vai a log.
export type DadosDoItemNoForm = {
  descricao: string;
  tipo: string;
  codigo: string;
  unidade: string;
};

const atualizarTelas = () => revalidatePath("/", "layout");

export async function criarItem(
  empresaId: string,
  dados: DadosDoItemNoForm,
): Promise<ResultadoDaAcao<{ id: string }>> {
  if (!apiIntegrada()) return { ok: true, id: "i_novo" };
  try {
    const item = await api.cadastrarItem(empresaId, { ...dados, codigo: dados.codigo || null });
    atualizarTelas();
    return { ok: true, id: item.id };
  } catch (erro) {
    return falha(erro);
  }
}

export async function editarItem(
  empresaId: string,
  id: string,
  dados: Partial<DadosDoItemNoForm>,
): Promise<ResultadoDaAcao> {
  if (!apiIntegrada()) return { ok: true };
  try {
    await api.editarItem(empresaId, id, {
      ...dados,
      ...(dados.codigo !== undefined && { codigo: dados.codigo || null }),
    });
    atualizarTelas();
    return { ok: true };
  } catch (erro) {
    return falha(erro);
  }
}

export async function excluirItem(empresaId: string, id: string): Promise<ResultadoDaAcao> {
  if (!apiIntegrada()) return { ok: true };
  try {
    await api.excluirItem(empresaId, id);
    atualizarTelas();
    return { ok: true };
  } catch (erro) {
    return falha(erro);
  }
}

// Atos sobre a Classificação do Item (I1 e I2). Sem `API_URL` a tela segue com a transição ilustrativa no
// navegador; com ela o ato vai à API, que confere o estado, grava o histórico e consome o limite do Plano.
export type AtoDaClassificacao = "pedir" | "confirmar" | "reabrir" | "corrigir" | "revisar";

export async function agirNaClassificacao(
  empresaId: string,
  id: string,
  ato: AtoDaClassificacao,
  cClassTrib?: string,
): Promise<ResultadoDaAcao> {
  if (!apiIntegrada()) return { ok: true };
  try {
    await api.agirNaClassificacao(
      empresaId,
      id,
      ato === "pedir" ? "" : ato,
      cClassTrib ? { cClassTrib } : undefined,
    );
    atualizarTelas();
    return { ok: true };
  } catch (erro) {
    return falha(erro);
  }
}

// Classificar todos (I1, padrão 7.3): o job roda no worker; a tela inicia e consulta o progresso. A consulta
// só revalida as telas quando a tarefa termina, para a lista e o uso do Plano acompanharem sem recarregar a
// cada passo.
export async function classificarTodos(
  empresaId: string,
): Promise<ResultadoDaAcao<{ tarefaId: string }>> {
  try {
    const { tarefaId } = await api.iniciarClassificarTodos(empresaId);
    return { ok: true, tarefaId };
  } catch (erro) {
    return falha(erro);
  }
}

export async function consultarClassificarTodos(
  empresaId: string,
  tarefaId: string,
): Promise<ResultadoDaAcao<{ tarefa: TarefaClassificarTodos }>> {
  try {
    const tarefa = await api.tarefaClassificarTodos(empresaId, tarefaId);
    if (tarefa.status === "concluido" || tarefa.status === "falhou") atualizarTelas();
    return { ok: true, tarefa };
  } catch (erro) {
    return falha(erro);
  }
}
