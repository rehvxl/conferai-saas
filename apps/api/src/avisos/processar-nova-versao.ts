import { randomUUID } from "node:crypto";
import type { ContextoDeJob } from "../modulo.ts";
import { garantirResumoDiff, listarConfirmadosAfetados } from "./calcular-afetados.ts";
import type { PayloadNovaVersaoAfetaItens } from "./enfileirar.ts";

const esquemaPayload = (bruto: unknown): PayloadNovaVersaoAfetaItens => {
  const p = bruto as PayloadNovaVersaoAfetaItens;
  if (!p?.versaoNovaId) throw new Error("payload do job sem versaoNovaId");
  return { versaoNovaId: p.versaoNovaId, versaoAnteriorId: p.versaoAnteriorId ?? null };
};

export const executarAvisosNovaVersao = async ({ sql, log, job }: ContextoDeJob) => {
  const { versaoNovaId, versaoAnteriorId } = esquemaPayload(job.payload);

  const resumo = await garantirResumoDiff(sql, versaoNovaId, versaoAnteriorId);
  if (!resumo) {
    log.warn({ versaoNovaId }, "avisos: diff da Versão não encontrado");
    return;
  }

  const porConta = await listarConfirmadosAfetados(sql, resumo);
  if (porConta.size === 0) return;

  const [versao] = await sql<{ rotulo: string }[]>`
    select rotulo from tabelas.versao where id = ${versaoNovaId}
  `;
  const rotulo = versao?.rotulo ?? "Versão nova";

  for (const [contaId, itens] of porConta) {
    const empresas = new Set(itens.map((i) => i.empresaId));
    const titulo = "Nova Versão das tabelas afeta Itens confirmados";
    const corpo = `${rotulo} afeta ${itens.length} ${itens.length === 1 ? "Item" : "Itens"} em ${empresas.size} ${empresas.size === 1 ? "Empresa atendida" : "Empresas atendidas"}.`;
    const id = randomUUID();

    const [inserido] = await sql<{ id: string }[]>`
      insert into avisos.aviso (
        id, conta_id, tipo, titulo, corpo, versao_id, referencia
      ) values (
        ${id},
        ${contaId},
        'nova_versao_afeta_itens',
        ${titulo},
        ${corpo},
        ${versaoNovaId},
        ${JSON.stringify({ quantidadeItens: itens.length, quantidadeEmpresas: empresas.size })}::jsonb
      )
      on conflict (conta_id, versao_id) where (tipo = 'nova_versao_afeta_itens')
      do nothing
      returning id
    `;

    const avisoId = inserido?.id;
    if (!avisoId) continue;

    for (const item of itens) {
      await sql`
        insert into avisos.item_afetado (aviso_id, item_id, empresa_id, mudancas)
        values (
          ${avisoId},
          ${item.itemId},
          ${item.empresaId},
          ${JSON.stringify(item.mudancas)}::jsonb
        )
        on conflict (aviso_id, item_id) do nothing
      `;
    }
  }

  log.info({ versaoNovaId, contas: porConta.size }, "avisos de nova Versão gravados");
};
