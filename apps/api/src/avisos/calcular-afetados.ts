import { type ResumoDeDiferencas, ResumoDeDiferencasSchema } from "@conferai/contratos";
import type postgres from "postgres";
import { calcularDiffVersoes, persistirDiffVersao } from "../tabelas/diff.ts";
import type { MudancaNoItemAfetado } from "./schema.ts";

type CodigosAfetados = {
  ncm: Set<string>;
  nbs: Set<string>;
  cClassTrib: Set<string>;
};

export const codigosAfetadosDoDiff = (resumo: ResumoDeDiferencas): CodigosAfetados => {
  const resultado: CodigosAfetados = {
    ncm: new Set(),
    nbs: new Set(),
    cClassTrib: new Set(),
  };
  for (const tabela of resumo.tabelas) {
    if (tabela.tabela !== "ncm" && tabela.tabela !== "nbs" && tabela.tabela !== "cclasstrib")
      continue;
    for (const mudanca of tabela.mudancas) {
      if (mudanca.tipo !== "alterado" && mudanca.tipo !== "removido") continue;
      if (tabela.tabela === "ncm") resultado.ncm.add(mudanca.codigo);
      if (tabela.tabela === "nbs") resultado.nbs.add(mudanca.codigo);
      if (tabela.tabela === "cclasstrib") resultado.cClassTrib.add(mudanca.codigo);
    }
  }
  return resultado;
};

type ClassificacaoConfirmada = {
  contaId: string;
  empresaId: string;
  itemId: string;
  ncmNbs: string;
  cClassTrib: string;
  tipoItem: "mercadoria" | "servico";
  codigoItem: string | null;
};

// O diff lista códigos alterados ou removidos; o tipo de mudança no Item segue o do diff.
const mudancasDoItem = (
  linha: ClassificacaoConfirmada,
  resumo: ResumoDeDiferencas,
): MudancaNoItemAfetado[] => {
  const mudancas: MudancaNoItemAfetado[] = [];
  const codigo = linha.codigoItem ?? linha.ncmNbs;
  const tipoTabela = linha.tipoItem === "mercadoria" ? "ncm" : "nbs";
  for (const tabela of resumo.tabelas) {
    if (tabela.tabela === tipoTabela) {
      const hit = tabela.mudancas.find(
        (m) => m.codigo === codigo && (m.tipo === "alterado" || m.tipo === "removido"),
      );
      if (hit)
        mudancas.push({
          campo: "ncm_nbs",
          tipo: hit.tipo === "removido" ? "removido" : "alterado",
        });
    }
    if (tabela.tabela === "cclasstrib") {
      const hit = tabela.mudancas.find(
        (m) => m.codigo === linha.cClassTrib && (m.tipo === "alterado" || m.tipo === "removido"),
      );
      if (hit)
        mudancas.push({
          campo: "c_class_trib",
          tipo: hit.tipo === "removido" ? "removido" : "alterado",
        });
    }
  }
  return mudancas;
};

export const listarConfirmadosAfetados = async (
  sql: postgres.Sql,
  resumo: ResumoDeDiferencas,
): Promise<
  Map<string, { empresaId: string; itemId: string; mudancas: MudancaNoItemAfetado[] }[]>
> => {
  const codigos = codigosAfetadosDoDiff(resumo);
  if (codigos.ncm.size === 0 && codigos.nbs.size === 0 && codigos.cClassTrib.size === 0) {
    return new Map();
  }

  const linhas = await sql<ClassificacaoConfirmada[]>`
    select
      r.conta_id as "contaId",
      r.empresa_id as "empresaId",
      r.item_id as "itemId",
      r.ncm_nbs as "ncmNbs",
      r.c_class_trib as "cClassTrib",
      i.tipo as "tipoItem",
      i.codigo as "codigoItem"
    from (
      select distinct on (item_id) *
      from classificacao.registro
      order by item_id, id desc
    ) r
    join catalogo.item i on i.id = r.item_id
    where r.estado = 'confirmada'
  `;

  const porConta = new Map<
    string,
    { empresaId: string; itemId: string; mudancas: MudancaNoItemAfetado[] }[]
  >();

  for (const linha of linhas) {
    const mudancas = mudancasDoItem(linha, resumo);
    if (mudancas.length === 0) continue;
    const lista = porConta.get(linha.contaId) ?? [];
    lista.push({ empresaId: linha.empresaId, itemId: linha.itemId, mudancas });
    porConta.set(linha.contaId, lista);
  }

  return porConta;
};

export const carregarResumoDiff = async (
  sql: postgres.Sql,
  versaoNovaId: string,
  versaoAnteriorId: string | null,
) => {
  const [linha] = await sql<{ resumo: unknown }[]>`
    select resumo from tabelas.diff_versao
    where versao_nova_id = ${versaoNovaId}
      and versao_anterior_id is not distinct from ${versaoAnteriorId}
  `;
  const lido = ResumoDeDiferencasSchema.safeParse(linha?.resumo);
  return lido.success ? lido.data : null;
};

// O diff da sincronização já vem de `tabelas.diff_versao`; na carga só enfileira. O job calcula
// na hora, quando ainda não há linha (carga completa) ou quando o resumo ficou incompleto.
export const garantirResumoDiff = async (
  sql: postgres.Sql,
  versaoNovaId: string,
  versaoAnteriorId: string | null,
) => {
  const guardado = await carregarResumoDiff(sql, versaoNovaId, versaoAnteriorId);
  if (guardado) return guardado;
  if (!versaoAnteriorId) return null;
  const resumo = await calcularDiffVersoes(sql, versaoAnteriorId, versaoNovaId);
  await persistirDiffVersao(sql, versaoAnteriorId, versaoNovaId, resumo);
  return resumo;
};
