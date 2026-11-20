"use server";

import { revalidatePath } from "next/cache";
import { limparCnpj } from "../../../componentes/ui/cnpj";
import { api, apiIntegrada, ErroDaApi } from "../../../dominio/api";
import { consultarCnpj, type FiltroDeEmpresas, listarEmpresas } from "../../../dominio/fonte";
import type { ResultadoConsultaCnpj } from "../../../dominio/tipos";

// Escritas e consulta de E2 e E4. Com `API_URL` vão à API (que decide limite, duplicidade e CNPJ baixado);
// sem ela, os protótipos seguem com dados ilustrativos. O CNPJ só viaja no corpo, nunca na URL (Q4).
export type DadosDaEmpresaNoForm = {
  razaoSocial: string;
  nomeFantasia: string;
  cnae: string;
  municipio: string;
  uf: string;
  regime: string;
};

export type ResultadoDaAcao<T = object> =
  | ({ ok: true } & T)
  | { ok: false; erro: string; codigo?: string };

const falha = (erro: unknown): { ok: false; erro: string; codigo?: string } => {
  if (erro instanceof ErroDaApi) {
    return {
      ok: false,
      erro: erro.titulo || "Não foi possível falar com o servidor. Nada foi alterado.",
      codigo: erro.codigo,
    };
  }
  throw erro;
};

export async function consultarCnpjDaEmpresa(cnpj: string): Promise<ResultadoConsultaCnpj> {
  if (!apiIntegrada()) {
    // Latência simulada: o estado "consultando" precisa existir nos protótipos.
    await new Promise((r) => setTimeout(r, 500));
    return consultarCnpj(cnpj);
  }
  try {
    const dados = await api.consultarCnpj(limparCnpj(cnpj));
    return { tipo: dados.situacaoCadastral === "baixada" ? "baixado" : "ok", dados };
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    // 404 (a fonte não conhece) e 400 (formato que ela não reconhece); o resto é a fonte ou a API fora do ar.
    return { tipo: erro.status === 404 || erro.status === 400 ? "nao-encontrado" : "indisponivel" };
  }
}

export async function cadastrarEmpresa(
  cnpj: string,
  dados: DadosDaEmpresaNoForm,
): Promise<ResultadoDaAcao<{ id: string }>> {
  if (!apiIntegrada()) return { ok: true, id: "e_1y9z3k" };
  try {
    const empresa = await api.cadastrarEmpresa({ cnpj: limparCnpj(cnpj), ...dados });
    revalidatePath("/", "layout");
    return { ok: true, id: empresa.id };
  } catch (erro) {
    return falha(erro);
  }
}

export async function editarEmpresa(
  id: string,
  mudancas: Partial<DadosDaEmpresaNoForm> & { arquivada?: boolean },
): Promise<ResultadoDaAcao> {
  if (!apiIntegrada()) return { ok: true };
  try {
    await api.editarEmpresa(id, mudancas);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (erro) {
    return falha(erro);
  }
}

// Busca de E1 por CNPJ: o termo viaja no corpo da ação (POST), nunca na URL (Q4). `null`: a API falhou.
// shortcut: só a primeira página; paginar quando a busca por CNPJ puder devolver mais de 20.
export async function buscarEmpresasPorCnpj(filtro: FiltroDeEmpresas) {
  try {
    return await listarEmpresas({ ...filtro, pagina: 1 });
  } catch (erro) {
    if (erro instanceof ErroDaApi) return null;
    throw erro;
  }
}
