import { randomUUID } from "node:crypto";
import type { ExclusaoConta } from "@conferai/contratos";
import { and, eq, gt } from "drizzle-orm";
import { ErroDoStripe } from "../assinaturas/erros.ts";
import type { Assinaturas } from "../assinaturas/servico.ts";
import { traduzirErroDoAuth } from "../contas/erros.ts";
import type { Contas } from "../contas/sessao.ts";
import { enfileirar } from "../fila/fila.ts";
import type { Logger } from "../logs.ts";
import type { Contexto } from "../modulo.ts";
import type { Portas } from "../portas.ts";
import { emailDeExclusaoConfirmada } from "./emails.ts";
import {
  ConfirmacaoInvalida,
  CredencialNecessaria,
  ExportacaoNaoEncontrada,
  ExportacaoNaoPronta,
  FalhaAoCancelarAssinatura,
} from "./erros.ts";
import { TIPO_JOB_EXPORTACAO_LGPD } from "./job-exportacao.ts";
import { excluirDadosDeTodosOsModulos } from "./orquestrador.ts";
import { exportacaoArquivo } from "./schema.ts";

const VINTE_QUATRO_HORAS_MS = 24 * 60 * 60 * 1000;
const REAUTENTICACAO_RECENTE_MS = 15 * 60 * 1000;

type Db = Contexto["db"];

export type DependenciasLgpd = {
  db: Db;
  sql: Contexto["sql"];
  log: Logger;
  contas: Contas;
  assinaturas: Assinaturas;
  email: Portas["email"];
  agora?: () => Date;
};

export const criarLgpd = ({
  db,
  sql,
  log,
  contas,
  assinaturas,
  email,
  agora = () => new Date(),
}: DependenciasLgpd) => {
  const listaModulos = async () => (await import("../modulos.ts")).modulos;
  const exigirCredencial = async (
    conta: { id: string; email: string },
    entradas: readonly ("senha" | "google")[],
    senha: string | undefined,
    sessaoAtualizadaEm: Date,
  ) => {
    const soGoogle = entradas.length === 1 && entradas[0] === "google";
    if (soGoogle) {
      if (agora().getTime() - sessaoAtualizadaEm.getTime() > REAUTENTICACAO_RECENTE_MS)
        throw new CredencialNecessaria();
      return;
    }
    if (!senha) throw new CredencialNecessaria();
    const senhaAtual = senha;
    try {
      await contas.auth.api.signInEmail({ body: { email: conta.email, password: senhaAtual } });
    } catch (erro) {
      traduzirErroDoAuth(erro);
    }
  };

  const iniciarExportacao = async (contaId: string) => {
    const id = randomUUID();
    const expiraEm = new Date(agora().getTime() + VINTE_QUATRO_HORAS_MS);
    await db.insert(exportacaoArquivo).values({
      id,
      contaId,
      status: "pendente",
      expiraEm,
    });
    await enfileirar(sql, {
      tipo: TIPO_JOB_EXPORTACAO_LGPD,
      payload: { exportacaoId: id, contaId },
    });
    return { id, status: "pendente" as const, expiraEm: expiraEm.toISOString() };
  };

  const obterExportacao = async (contaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(exportacaoArquivo)
      .where(and(eq(exportacaoArquivo.id, id), eq(exportacaoArquivo.contaId, contaId)));
    if (!linha || linha.expiraEm < agora()) throw new ExportacaoNaoEncontrada();
    return {
      id: linha.id,
      status: linha.status,
      expiraEm: linha.expiraEm.toISOString(),
      pronto: linha.status === "pronto",
    };
  };

  const baixarExportacao = async (contaId: string, id: string) => {
    const [linha] = await db
      .select()
      .from(exportacaoArquivo)
      .where(
        and(
          eq(exportacaoArquivo.id, id),
          eq(exportacaoArquivo.contaId, contaId),
          gt(exportacaoArquivo.expiraEm, agora()),
        ),
      );
    if (!linha) throw new ExportacaoNaoEncontrada();
    if (linha.status !== "pronto" || !linha.conteudo) throw new ExportacaoNaoPronta();
    return linha.conteudo;
  };

  const excluirConta = async (
    contaId: string,
    conta: { id: string; email: string; name: string },
    entradas: readonly ("senha" | "google")[],
    pedido: ExclusaoConta,
    sessaoAtualizadaEm: Date,
  ) => {
    if (pedido.confirmacao !== "excluir minha conta") throw new ConfirmacaoInvalida();
    await exigirCredencial(conta, entradas, pedido.senha, sessaoAtualizadaEm);
    try {
      await assinaturas.cancelarParaExclusaoDaConta(contaId);
    } catch (err) {
      if (err instanceof ErroDoStripe) throw new FalhaAoCancelarAssinatura();
      throw err;
    }
    const emailDestino = conta.email;
    await db.transaction(async (tx) => {
      await excluirDadosDeTodosOsModulos(contaId, tx, await listaModulos());
    });
    try {
      await email.enviar(emailDeExclusaoConfirmada(emailDestino));
    } catch (err) {
      log.warn({ err, contaId }, "não foi possível enviar o e-mail de exclusão");
    }
  };

  return { iniciarExportacao, obterExportacao, baixarExportacao, excluirConta };
};

export type Lgpd = ReturnType<typeof criarLgpd>;
