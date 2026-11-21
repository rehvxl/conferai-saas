import { eq, inArray } from "drizzle-orm";
import { assinatura } from "../assinaturas/schema.ts";
import { aviso, itemAfetado } from "../avisos/schema.ts";
import { item } from "../catalogo/schema.ts";
import { registro } from "../classificacao/schema.ts";
import { conta, credencial, sessao, verificacao } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";
import { importacao } from "../importacao/schema.ts";
import type { Contexto, TransacaoDoModulo } from "../modulo.ts";
import { consumo, eventoDeConcessao } from "../planos/schema.ts";
import { simulacao } from "../simulacao/schema.ts";
import { chamada, eventoOrcamento, orcamentoMensal } from "../sugestao-ia/schema.ts";
import { serializarLinhas } from "./serializar.ts";

export const exportarDadosContas = async (contaId: string, db: Contexto["db"]) => {
  const [linha] = await db.select().from(conta).where(eq(conta.id, contaId));
  if (!linha) return { conta: null };
  const credenciais = await db
    .select({
      providerId: credencial.providerId,
      criadoEm: credencial.createdAt,
    })
    .from(credencial)
    .where(eq(credencial.userId, contaId));
  const sessoes = await db
    .select({ id: sessao.id, expiraEm: sessao.expiresAt, criadaEm: sessao.createdAt })
    .from(sessao)
    .where(eq(sessao.userId, contaId));
  const { image: _imagem, ...contaSemImagem } = linha;
  return {
    conta: serializarLinhas([contaSemImagem])[0],
    credenciais: serializarLinhas(credenciais),
    sessoes: serializarLinhas(sessoes),
  };
};

export const excluirDadosContas = async (contaId: string, tx: TransacaoDoModulo) => {
  const [linha] = await tx.select({ email: conta.email }).from(conta).where(eq(conta.id, contaId));
  if (!linha) return;
  await tx.delete(verificacao).where(eq(verificacao.identifier, linha.email));
  await tx.delete(conta).where(eq(conta.id, contaId));
};

export const exportarDadosPlanos = async (contaId: string, db: Contexto["db"]) => ({
  eventosDeConcessao: serializarLinhas(
    await db.select().from(eventoDeConcessao).where(eq(eventoDeConcessao.contaId, contaId)),
  ),
  consumo: serializarLinhas(await db.select().from(consumo).where(eq(consumo.contaId, contaId))),
});

export const excluirDadosPlanos = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(consumo).where(eq(consumo.contaId, contaId));
  await tx.delete(eventoDeConcessao).where(eq(eventoDeConcessao.contaId, contaId));
};

export const exportarDadosAssinaturas = async (contaId: string, db: Contexto["db"]) => ({
  assinatura: serializarLinhas(
    await db.select().from(assinatura).where(eq(assinatura.contaId, contaId)),
  ),
});

export const excluirDadosAssinaturas = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(assinatura).where(eq(assinatura.contaId, contaId));
};

export const exportarDadosEmpresasAtendidas = async (contaId: string, db: Contexto["db"]) => ({
  empresasAtendidas: serializarLinhas(
    await db.select().from(empresaAtendida).where(eq(empresaAtendida.contaId, contaId)),
  ),
});

export const excluirDadosEmpresasAtendidas = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(empresaAtendida).where(eq(empresaAtendida.contaId, contaId));
};

export const exportarDadosCatalogo = async (contaId: string, db: Contexto["db"]) => ({
  itens: serializarLinhas(await db.select().from(item).where(eq(item.contaId, contaId))),
});

export const excluirDadosCatalogo = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(item).where(eq(item.contaId, contaId));
};

export const exportarDadosImportacao = async (contaId: string, db: Contexto["db"]) => ({
  importacoes: serializarLinhas(
    await db.select().from(importacao).where(eq(importacao.contaId, contaId)),
  ),
});

export const excluirDadosImportacao = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(importacao).where(eq(importacao.contaId, contaId));
};

export const exportarDadosClassificacao = async (contaId: string, db: Contexto["db"]) => ({
  registros: serializarLinhas(
    await db.select().from(registro).where(eq(registro.contaId, contaId)),
  ),
});

// Exceção à regra de imutabilidade do histórico: exclusão LGPD da Conta apaga todos os registros (docs/arquitetura/classificacao.md).
export const excluirDadosClassificacao = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(registro).where(eq(registro.contaId, contaId));
};

export const exportarDadosSugestaoIa = async (contaId: string, db: Contexto["db"]) => ({
  chamadas: serializarLinhas(await db.select().from(chamada).where(eq(chamada.contaId, contaId))),
  orcamentoMensal: serializarLinhas(
    await db.select().from(orcamentoMensal).where(eq(orcamentoMensal.contaId, contaId)),
  ),
  orcamentoPersonalizado: serializarLinhas(
    await db.select().from(eventoOrcamento).where(eq(eventoOrcamento.contaId, contaId)),
  ),
});

export const excluirDadosSugestaoIa = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(chamada).where(eq(chamada.contaId, contaId));
  await tx.delete(orcamentoMensal).where(eq(orcamentoMensal.contaId, contaId));
  await tx.delete(eventoOrcamento).where(eq(eventoOrcamento.contaId, contaId));
};

export const exportarDadosSimulacao = async (contaId: string, db: Contexto["db"]) => ({
  simulacoes: serializarLinhas(
    await db.select().from(simulacao).where(eq(simulacao.contaId, contaId)),
  ),
});

export const excluirDadosSimulacao = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(simulacao).where(eq(simulacao.contaId, contaId));
};

export const exportarDadosAvisos = async (contaId: string, db: Contexto["db"]) => {
  const avisos = await db.select().from(aviso).where(eq(aviso.contaId, contaId));
  const avisoIds = avisos.map((linha) => linha.id);
  const itensAfetados =
    avisoIds.length > 0
      ? await db.select().from(itemAfetado).where(inArray(itemAfetado.avisoId, avisoIds))
      : [];
  return {
    avisos: serializarLinhas(avisos),
    itensAfetados: serializarLinhas(itensAfetados),
  };
};

export const excluirDadosAvisos = async (contaId: string, tx: TransacaoDoModulo) => {
  await tx.delete(aviso).where(eq(aviso.contaId, contaId));
};
