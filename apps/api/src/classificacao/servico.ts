import type {
  Classificacao,
  ClassificacaoAvulsa,
  ClassificacaoAvulsaEntrada,
  ConfiancaDaClassificacao,
  EstadoDoItem,
  ResumoDaClassificacao,
  VersaoDaClassificacao,
} from "@conferai/contratos";
import { normalizarCodigoDoItem } from "@conferai/contratos";
import { and, count, desc, eq, getTableColumns, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import type { Catalogo } from "../catalogo/index.ts";
import type { Contas } from "../contas/index.ts";
import { trechoDoArtigo } from "../corpus/busca.ts";
import { EmpresaAtendidaArquivada, type EmpresasAtendidas } from "../empresas-atendidas/index.ts";
import { RequisicaoInvalida } from "../erros.ts";
import { enfileirar, jobClassificarTodosAtivo } from "../fila/fila.ts";
import { LimiteDoPlanoAtingido, type Planos } from "../planos/index.ts";
import { VERSAO_PROMPT } from "../sugestao-ia/prompt.ts";
import type { SugestaoIa } from "../sugestao-ia/servico.ts";
import { VersaoTabelasNaoEncontrada } from "../tabelas/erros.ts";
import type { Tabelas } from "../tabelas/servico.ts";
import {
  lerTarefaClassificarTodos,
  type PayloadClassificarTodos,
  progressoVazio,
  TIPO_JOB_CLASSIFICAR_TODOS,
} from "./classificar-todos.ts";
import {
  CClassTribInexistente,
  ClassificacaoConfirmadaBloqueiaCodigo,
  ClassificacaoNaoEncontrada,
  ItemComClassificacao,
  ItemJaClassificado,
  ItemSemCodigo,
  SemRespostaUnicaDaTabela,
  TarefaClassificarTodosNaoEncontrada,
  TransicaoInvalida,
} from "./erros.ts";
import { registro } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Executor = Pick<Db, "select" | "insert" | "execute" | "delete">;
type Linha = typeof registro.$inferSelect;
type Dono = { contaId: string; empresaId: string; itemId: string };
type DadosDoItem = Awaited<ReturnType<Catalogo["dadosDoItem"]>>;
type Resposta = {
  versao: { id: string; rotulo: string; dataPublicacao: string };
  cClassTrib: { codigo: string; descricao: string; cst: string; fundamentacaoLegal: string };
  vinculada: boolean;
};

export type DependenciasClassificacao = {
  db: Db;
  conexao: postgres.Sql;
  catalogo: Pick<Catalogo, "dadosDoItem">;
  idsSemClassificacao: (contaId: string, empresaId: string) => Promise<string[]>;
  tabelas: Pick<Tabelas, "candidatosDoCodigo" | "obterCClassTrib" | "resolverVersao">;
  planos: Pick<Planos, "registrarConsumo">;
  empresasAtendidas: Pick<EmpresasAtendidas, "obter">;
  contas: Pick<Contas, "emailsDe">;
  sugestaoIa: () => Pick<SugestaoIa, "sugerirClassificacao">;
  agora?: () => Date;
};

// A Classificação atual de um Item para quem lista Itens (o `catalogo`): o estado e o resumo.
export type DaClassificacao = {
  estado: Exclude<EstadoDoItem, "sem-classificacao">;
  resumo: ResumoDaClassificacao;
};

// Atos de uma Conta: o histórico deles não se apaga, e o Item que os tem não pode ser excluído.
const DECISOES = ["corrigida", "confirmada", "reaberta", "revisada"] as const;

const MOTIVO_CODIGO_MUDOU =
  "O NCM ou NBS do Item mudou depois da sugestão e a tabela não tem resposta única para o novo código. Confira a sugestão.";
const MOTIVO_SEM_CODIGO =
  "O NCM ou NBS do Item foi removido depois da sugestão. Confira a sugestão.";
const MOTIVO_SEM_VAGA =
  "O NCM ou NBS do Item mudou depois da sugestão e o limite de Classificações do Plano foi atingido. Confira a sugestão.";

const tipoDoCodigo = (tipo: DadosDoItem["tipo"]) => (tipo === "servico" ? "nbs" : "ncm");
const confiancaPorExtenso = (valor: number): ConfiancaDaClassificacao =>
  valor >= 0.85 ? "alta" : valor >= 0.7 ? "média" : "baixa";
const textoBaseLegalDaIa = (
  trechos: { documento: string; referencia: string; trecho: string }[],
) =>
  trechos.length > 0
    ? trechos.map((b) => `${b.documento}, ${b.referencia}: ${b.trecho}`).join(" ")
    : "Fundamentação sugerida pela IA (sem trecho do corpus vinculado).";
const metadadosIaDaLinha = (l: Linha) =>
  l.origem !== "ia"
    ? {}
    : {
        ...(l.justificativaIa ? { justificativa: l.justificativaIa } : {}),
        ...(l.confiancaIa != null ? { confianca: confiancaPorExtenso(Number(l.confiancaIa)) } : {}),
        ...(l.modeloIa ? { modelo: l.modeloIa } : {}),
        ...(l.versaoPrompt ? { versaoPrompt: l.versaoPrompt } : {}),
      };
const paraVersao = (l: Linha): VersaoDaClassificacao => ({
  id: l.versaoId,
  rotulo: l.versaoRotulo,
  dataPublicacao: l.versaoData,
});
const estadoDe = (l: Linha): DaClassificacao["estado"] =>
  l.estado === "confirmada" ? "confirmada" : l.aRevisarMotivo ? "a-revisar" : "sugerida";
const codigosDe = (l: Linha) => ({ ncmNbs: l.ncmNbs, cst: l.cst, cClassTrib: l.cClassTrib });
const paraResumo = (l: Linha, comDecisao: boolean): ResumoDaClassificacao => ({
  estado: l.estado,
  aRevisar: l.aRevisarMotivo ? { motivo: l.aRevisarMotivo } : null,
  origem: l.origem,
  codigos: codigosDe(l),
  versao: paraVersao(l),
  comDecisao,
});

// Interface pública do módulo. Toda função recebe o `contaId` da sessão e o põe em toda consulta; o Item e a
// Empresa atendida são conferidos pelo `catalogo` e pelas `empresasAtendidas`: de outra Conta é "não
// encontrado". Descrição de Item e códigos nunca vão a log.
export const criarClassificacao = ({
  db,
  conexao,
  catalogo,
  idsSemClassificacao,
  tabelas,
  planos,
  empresasAtendidas,
  contas,
  sugestaoIa,
  agora = () => new Date(),
}: DependenciasClassificacao) => {
  const doItem = (d: Dono) => and(eq(registro.contaId, d.contaId), eq(registro.itemId, d.itemId));

  // A tabela cita o artigo da LC 214/2025 (ex.: "Art. 125", "Art. 409, § 2º"); a regra mostra o caput dele.
  const trechoDaRegra = async (fundamentacao: string) => {
    const artigo = /\bart\.?\s*(\d+)/i.exec(fundamentacao)?.[1];
    return artigo ? trechoDoArtigo(conexao, "LC 214/2025", Number(artigo)) : null;
  };

  // Serializa os atos sobre o mesmo Item: dois confirmar ao mesmo tempo não geram dois registros.
  const comTrava = <T>(itemId: string, fn: (tx: Executor) => Promise<T>) =>
    db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`classificacao:${itemId}`}))`);
      return fn(tx);
    });

  const ultimoDe = async (ex: Executor, d: Dono) => {
    const [linha] = await ex
      .select()
      .from(registro)
      .where(doItem(d))
      .orderBy(desc(registro.id))
      .limit(1);
    return linha;
  };

  // Escrever numa Empresa atendida arquivada não vale: ela é só leitura até desarquivar.
  const exigirEscrita = async (d: Dono) => {
    if ((await empresasAtendidas.obter(d.contaId, d.empresaId)).arquivada)
      throw new EmpresaAtendidaArquivada();
  };

  // Nenhum ato escreve em registro existente: o histórico só cresce.
  const acrescentar = async (
    ex: Executor,
    d: Dono,
    dados: Omit<typeof registro.$inferInsert, "id" | "contaId" | "empresaId" | "itemId" | "em">,
  ) => {
    const [novo] = await ex
      .insert(registro)
      .values({
        ...dados,
        contaId: d.contaId,
        empresaId: d.empresaId,
        itemId: d.itemId,
        em: agora(),
      })
      .returning();
    return novo as Linha;
  };

  // O que um ato que não muda o enquadramento herda do registro anterior.
  const herdar = (l: Linha) => ({
    origem: l.origem,
    ncmNbs: l.ncmNbs,
    cst: l.cst,
    cClassTrib: l.cClassTrib,
    vinculada: l.vinculada,
    baseLegal: l.baseLegal,
    versaoId: l.versaoId,
    versaoRotulo: l.versaoRotulo,
    versaoData: l.versaoData,
    justificativaIa: l.justificativaIa,
    confiancaIa: l.confiancaIa,
    modeloIa: l.modeloIa,
    versaoPrompt: l.versaoPrompt,
  });

  // O que a Versão (a vigente, se não vier `versaoId`) diz de um cClassTrib para o código: CST, base legal e
  // a checagem.
  const conferirNaVersao = async (
    tipo: "ncm" | "nbs",
    codigo: string,
    cClassTrib: string,
    versaoId?: string,
  ): Promise<Resposta | null> => {
    const [{ versao, cClassTrib: achado }, { candidatos }] = await Promise.all([
      tabelas.obterCClassTrib({ versaoId, codigo: cClassTrib }),
      tabelas.candidatosDoCodigo({ versaoId, tipo, codigo }),
    ]);
    return achado
      ? { versao, cClassTrib: achado, vinculada: candidatos.some((c) => c.codigo === cClassTrib) }
      : null;
  };

  const dadosDaVersao = (r: Resposta) => ({
    cst: r.cClassTrib.cst,
    cClassTrib: r.cClassTrib.codigo,
    vinculada: r.vinculada,
    baseLegal: r.cClassTrib.fundamentacaoLegal,
    versaoId: r.versao.id,
    versaoRotulo: r.versao.rotulo,
    versaoData: r.versao.dataPublicacao,
  });

  // A regra: um NCM ou NBS com um único cClassTrib na Versão vigente. Consome uma Classificação do Plano.
  const sugerirPorIa = async (ex: Executor, d: Dono, item: DadosDoItem) => {
    if (!item.codigo) throw new ItemSemCodigo();
    const { id: versaoId, rotulo, dataPublicacao } = await tabelas.resolverVersao({});
    const sugestao = await sugestaoIa().sugerirClassificacao({
      contaId: d.contaId,
      empresaAtendidaId: d.empresaId,
      item: {
        descricao: item.descricao,
        ...(item.tipo === "servico" ? { nbs: item.codigo } : { ncm: item.codigo }),
        unidade: item.unidade,
      },
      versaoTabelasId: versaoId,
    });
    const codigo = item.codigo;
    const resposta = await conferirNaVersao(
      tipoDoCodigo(item.tipo),
      codigo,
      sugestao.cClassTrib,
      versaoId,
    );
    if (!resposta) throw new CClassTribInexistente();
    await planos.registrarConsumo(d.contaId, "classificacao");
    const motivoRevisao =
      sugestao.aRevisar && sugestao.motivoRevisao
        ? sugestao.motivoRevisao
        : sugestao.aRevisar
          ? "A validação da sugestão por IA pediu revisão humana."
          : null;
    return acrescentar(ex, d, {
      acao: "sugerida",
      estado: "sugerida",
      origem: "ia",
      ncmNbs: codigo,
      cst: sugestao.cst,
      cClassTrib: sugestao.cClassTrib,
      vinculada: resposta.vinculada,
      baseLegal: textoBaseLegalDaIa(sugestao.baseLegal),
      versaoId,
      versaoRotulo: rotulo,
      versaoData: dataPublicacao,
      aRevisarMotivo: motivoRevisao,
      justificativaIa: sugestao.justificativa,
      confiancaIa: String(sugestao.confianca),
      modeloIa: sugestao.modelo,
      versaoPrompt: VERSAO_PROMPT,
    });
  };

  const sugerirPorRegra = async (ex: Executor, d: Dono, item: DadosDoItem) => {
    if (!item.codigo) throw new ItemSemCodigo();
    const { versao, candidatos } = await tabelas.candidatosDoCodigo({
      tipo: tipoDoCodigo(item.tipo),
      codigo: item.codigo,
    });
    const [unico] = candidatos;
    if (candidatos.length !== 1 || !unico) throw new SemRespostaUnicaDaTabela();
    // shortcut: consome antes de gravar, e uma falha ao gravar perde a unidade do mês; mover o consumo para a
    // mesma transação quando `planos` aceitar um executor.
    await planos.registrarConsumo(d.contaId, "classificacao");
    return acrescentar(ex, d, {
      acao: "sugerida",
      estado: "sugerida",
      origem: "regra",
      ncmNbs: item.codigo,
      ...dadosDaVersao({ versao, cClassTrib: unico, vinculada: true }),
      aRevisarMotivo: null,
    });
  };

  const marcarARevisar = (ex: Executor, d: Dono, ultimo: Linha, motivo: string) =>
    ultimo.aRevisarMotivo === motivo
      ? undefined
      : acrescentar(ex, d, {
          ...herdar(ultimo),
          acao: "a-revisar",
          estado: "sugerida",
          aRevisarMotivo: motivo,
        });

  // ---- Leitura -------------------------------------------------------------------------------

  // O registro mais recente de cada Item (com a marca de decisão), do Item pedido ou de todos os da
  // Empresa atendida (ou da Conta, sem `empresaId`).
  // shortcut: lê uma linha por Item classificado, sem paginar; o `catalogo` filtra com a lista de ids, o que
  // vale até uns 60 mil Itens por Empresa (limite de parâmetros do Postgres).
  const atuaisDaConta = async (contaId: string, empresaId?: string, itemId?: string) => {
    const linhas = await db
      .selectDistinctOn([registro.itemId], {
        ...getTableColumns(registro),
        comDecisao: sql<boolean>`bool_or(${registro.acao} in ('corrigida','confirmada','reaberta','revisada')) over (partition by ${registro.itemId})`,
      })
      .from(registro)
      .where(
        and(
          eq(registro.contaId, contaId),
          empresaId ? eq(registro.empresaId, empresaId) : undefined,
          itemId ? eq(registro.itemId, itemId) : undefined,
        ),
      )
      .orderBy(registro.itemId, desc(registro.id));
    return linhas;
  };

  const atuais = async (
    contaId: string,
    empresaId: string,
    itemId?: string,
  ): Promise<Map<string, DaClassificacao>> =>
    new Map(
      (await atuaisDaConta(contaId, empresaId, itemId)).map((linha) => {
        const { comDecisao, ...l } = linha as Linha & { comDecisao: boolean };
        return [l.itemId, { estado: estadoDe(l), resumo: paraResumo(l, comDecisao) }] as const;
      }),
    );

  // Contagens por estado de cada Empresa atendida da Conta; quem não tem Classificação fica de fora.
  const contagensDaConta = async (contaId: string) => {
    const porEmpresa = new Map<
      string,
      { sugeridas: number; aRevisar: number; confirmadas: number }
    >();
    for (const linha of await atuaisDaConta(contaId)) {
      const l = linha as Linha;
      const c = porEmpresa.get(l.empresaId) ?? { sugeridas: 0, aRevisar: 0, confirmadas: 0 };
      const estado = estadoDe(l);
      if (estado === "confirmada") c.confirmadas++;
      else {
        c.sugeridas++;
        if (estado === "a-revisar") c.aRevisar++;
      }
      porEmpresa.set(l.empresaId, c);
    }
    return porEmpresa;
  };

  const obter = async (
    contaId: string,
    empresaId: string,
    itemId: string,
  ): Promise<Classificacao> => {
    await catalogo.dadosDoItem(contaId, empresaId, itemId);
    const d = { contaId, empresaId, itemId };
    const linhas = await db.select().from(registro).where(doItem(d)).orderBy(registro.id);
    const atual = linhas.at(-1);
    if (!atual) throw new ClassificacaoNaoEncontrada();
    const emails = await contas.emailsDe([contaId]);
    const conta = emails.get(contaId) ?? "Conta";
    const quem = (l: Linha) =>
      l.acao === "sugerida" || l.acao === "a-revisar"
        ? l.origem === "regra"
          ? "Regra da tabela"
          : "IA"
        : conta;
    const confirmacao =
      atual.estado === "confirmada" ? linhas.findLast((l) => l.acao === "confirmada") : undefined;
    return {
      ...paraResumo(
        atual,
        linhas.some((l) => (DECISOES as readonly string[]).includes(l.acao)),
      ),
      ...metadadosIaDaLinha(atual),
      baseLegal: {
        texto: atual.baseLegal,
        cClassTrib: atual.cClassTrib,
        trecho: atual.origem === "regra" ? await trechoDaRegra(atual.baseLegal) : null,
      },
      vinculada: atual.vinculada,
      confirmadaPor: confirmacao ? conta : null,
      confirmadaEm: confirmacao ? confirmacao.em.toISOString() : null,
      historico: linhas.map((l) => ({
        em: l.em.toISOString(),
        acao: l.acao,
        conta: quem(l),
        codigos: codigosDe(l),
        versao: paraVersao(l),
      })),
    };
  };

  // ---- Atos ----------------------------------------------------------------------------------

  const pedir = async (contaId: string, empresaId: string, itemId: string) => {
    const item = await catalogo.dadosDoItem(contaId, empresaId, itemId);
    const d = { contaId, empresaId, itemId };
    await exigirEscrita(d);
    await comTrava(itemId, async (tx) => {
      if (await ultimoDe(tx, d)) throw new ItemJaClassificado();
      try {
        await sugerirPorRegra(tx, d, item);
      } catch (erro) {
        if (erro instanceof SemRespostaUnicaDaTabela) await sugerirPorIa(tx, d, item);
        else throw erro;
      }
    });
    return obter(contaId, empresaId, itemId);
  };

  // Um ato sobre a Classificação atual, com as transições válidas conferidas dentro da trava.
  const agir = async (
    contaId: string,
    empresaId: string,
    itemId: string,
    ato: (tx: Executor, d: Dono, ultimo: Linha, item: DadosDoItem) => Promise<unknown>,
  ) => {
    const item = await catalogo.dadosDoItem(contaId, empresaId, itemId);
    const d = { contaId, empresaId, itemId };
    await exigirEscrita(d);
    await comTrava(itemId, async (tx) => {
      const ultimo = await ultimoDe(tx, d);
      if (!ultimo) throw new ClassificacaoNaoEncontrada();
      await ato(tx, d, ultimo, item);
    });
    return obter(contaId, empresaId, itemId);
  };

  const confirmar = (contaId: string, empresaId: string, itemId: string) =>
    agir(contaId, empresaId, itemId, async (tx, d, ultimo) => {
      if (ultimo.estado !== "sugerida")
        throw new TransicaoInvalida("Esta Classificação já está confirmada.");
      // Confirmar é ato da Conta: tira a marca "a revisar" e fica registrado quem e quando.
      await acrescentar(tx, d, {
        ...herdar(ultimo),
        acao: "confirmada",
        estado: "confirmada",
        aRevisarMotivo: null,
      });
    });

  const reabrir = (contaId: string, empresaId: string, itemId: string) =>
    agir(contaId, empresaId, itemId, async (tx, d, ultimo) => {
      if (ultimo.estado !== "confirmada")
        throw new TransicaoInvalida("Só uma Classificação confirmada pode ser reaberta.");
      await acrescentar(tx, d, {
        ...herdar(ultimo),
        acao: "reaberta",
        estado: "sugerida",
        aRevisarMotivo: null,
      });
    });

  const corrigir = (contaId: string, empresaId: string, itemId: string, cClassTrib: string) =>
    agir(contaId, empresaId, itemId, async (tx, d, ultimo, item) => {
      if (ultimo.estado !== "sugerida")
        throw new TransicaoInvalida("Reabra a Classificação confirmada antes de corrigi-la.");
      if (!item.codigo) throw new ItemSemCodigo();
      const resposta = await conferirNaVersao(tipoDoCodigo(item.tipo), item.codigo, cClassTrib);
      if (!resposta) throw new CClassTribInexistente();
      await acrescentar(tx, d, {
        origem: ultimo.origem,
        ncmNbs: item.codigo,
        ...dadosDaVersao(resposta),
        acao: "corrigida",
        estado: "sugerida",
        aRevisarMotivo: null,
      });
    });

  // "Manter confirmada, revisada na Versão X" (Q5): registra Conta, data e a Versão vigente; a Classificação
  // continua confirmada, sem novo estado.
  const revisar = (contaId: string, empresaId: string, itemId: string) =>
    agir(contaId, empresaId, itemId, async (tx, d, ultimo) => {
      if (ultimo.estado !== "confirmada")
        throw new TransicaoInvalida("Só uma Classificação confirmada tem revisão registrada.");
      const vigente = await tabelas.resolverVersao({});
      if (vigente.id === ultimo.versaoId)
        throw new TransicaoInvalida(
          "Não há Versão das tabelas mais nova que a desta Classificação.",
        );
      const resposta = await conferirNaVersao(
        ultimo.ncmNbs.length === 9 ? "nbs" : "ncm",
        ultimo.ncmNbs,
        ultimo.cClassTrib,
        vigente.id,
      );
      if (!resposta)
        throw new TransicaoInvalida(
          "O cClassTrib desta Classificação não existe na Versão vigente. Reabra e corrija.",
        );
      await acrescentar(tx, d, {
        origem: ultimo.origem,
        ncmNbs: ultimo.ncmNbs,
        ...dadosDaVersao(resposta),
        acao: "revisada",
        estado: "confirmada",
        aRevisarMotivo: null,
      });
    });

  // ---- Ganchos do `catalogo` -----------------------------------------------------------------

  // Antes de mudar o NCM ou NBS: a Classificação confirmada precisa ser reaberta.
  const exigirCodigoLivre = async (contaId: string, itemId: string) => {
    const [ultimo] = await db
      .select({ estado: registro.estado })
      .from(registro)
      .where(and(eq(registro.contaId, contaId), eq(registro.itemId, itemId)))
      .orderBy(desc(registro.id))
      .limit(1);
    if (ultimo?.estado === "confirmada") throw new ClassificacaoConfirmadaBloqueiaCodigo();
  };

  // Item novo ou com NCM ou NBS que mudou: a regra sugere se a tabela tem resposta única; sem ela, a
  // sugestão que já existia fica marcada "a revisar". Nunca recusa o Item: sem Versão das tabelas ou sem
  // vaga no Plano, só não classifica (o contador pede depois).
  const reavaliar = async (contaId: string, empresaId: string, item: DadosDoItem) => {
    const d = { contaId, empresaId, itemId: item.id };
    return comTrava(item.id, async (tx) => {
      const ultimo = await ultimoDe(tx, d);
      const resultado = { semVaga: false };
      if (ultimo?.estado === "confirmada") return resultado;
      const marcar = async (motivo: string) => {
        if (ultimo) await marcarARevisar(tx, d, ultimo, motivo);
        return resultado;
      };
      if (!item.codigo) return marcar(MOTIVO_SEM_CODIGO);
      try {
        await sugerirPorRegra(tx, d, item);
      } catch (erro) {
        if (erro instanceof SemRespostaUnicaDaTabela) return marcar(MOTIVO_CODIGO_MUDOU);
        if (erro instanceof LimiteDoPlanoAtingido) {
          resultado.semVaga = true;
          return marcar(MOTIVO_SEM_VAGA);
        }
        // Sem Versão das tabelas (banco novo, antes da carga) não há o que sugerir.
        if (!(erro instanceof VersaoTabelasNaoEncontrada)) throw erro;
      }
      return resultado;
    });
  };

  // Antes de excluir o Item: o histórico de decisões não se apaga (409). Só a sugestão automática, que
  // nenhuma Conta decidiu, vai junto com o Item.
  const liberarParaExclusao = async (contaId: string, itemId: string) => {
    await comTrava(itemId, async (tx) => {
      const linhas = await tx
        .select({ acao: registro.acao })
        .from(registro)
        .where(and(eq(registro.contaId, contaId), eq(registro.itemId, itemId)));
      if (linhas.some((l) => (DECISOES as readonly string[]).includes(l.acao)))
        throw new ItemComClassificacao();
      await tx
        .delete(registro)
        .where(and(eq(registro.contaId, contaId), eq(registro.itemId, itemId)));
    });
  };

  const sugestaoAvulsaDe = (
    origem: "regra" | "ia",
    ncmNbs: string,
    resposta: Resposta,
    extras?: {
      aRevisarMotivo: string | null;
      justificativa?: string;
      confianca?: ConfiancaDaClassificacao;
      modelo?: string;
    },
  ): ClassificacaoAvulsa => ({
    estado: "sugerida",
    aRevisar: extras?.aRevisarMotivo ? { motivo: extras.aRevisarMotivo } : null,
    origem,
    codigos: { ncmNbs, cst: resposta.cClassTrib.cst, cClassTrib: resposta.cClassTrib.codigo },
    versao: resposta.versao,
    baseLegal: {
      texto: resposta.cClassTrib.fundamentacaoLegal,
      cClassTrib: resposta.cClassTrib.codigo,
    },
    vinculada: resposta.vinculada,
    ...(extras?.justificativa ? { justificativa: extras.justificativa } : {}),
    ...(extras?.confianca ? { confianca: extras.confianca } : {}),
    ...(extras?.modelo ? { modelo: extras.modelo } : {}),
    ...(origem === "ia" ? { versaoPrompt: VERSAO_PROMPT } : {}),
    salva: false,
  });

  const iniciarClassificarTodos = async (contaId: string, empresaId: string) => {
    if ((await empresasAtendidas.obter(contaId, empresaId)).arquivada)
      throw new EmpresaAtendidaArquivada();
    const existente = await jobClassificarTodosAtivo(conexao, contaId, empresaId);
    if (existente) return { tarefaId: existente };
    const itemIds = await idsSemClassificacao(contaId, empresaId);
    const { id, rotulo, dataPublicacao } = await tabelas.resolverVersao({});
    const payload: PayloadClassificarTodos = {
      contaId,
      empresaId,
      versao: { id, rotulo, dataPublicacao },
      itemIds,
      indice: 0,
      progresso: progressoVazio(itemIds.length),
      parada: null,
      atualizadaEm: agora().toISOString(),
    };
    return { tarefaId: await enfileirar(conexao, { tipo: TIPO_JOB_CLASSIFICAR_TODOS, payload }) };
  };

  const obterTarefaClassificarTodos = async (
    contaId: string,
    empresaId: string,
    tarefaId: string,
  ) => {
    const tarefa = await lerTarefaClassificarTodos(conexao, contaId, empresaId, tarefaId);
    if (!tarefa) throw new TarefaClassificarTodosNaoEncontrada();
    await empresasAtendidas.obter(contaId, empresaId);
    return tarefa;
  };

  type OpcoesClassificacaoAvulsa = {
    consumirPlano?: boolean;
    ia?: { ignorarOrcamento?: boolean; registrarCusto?: boolean };
  };

  type ResultadoClassificacaoAvulsa = ClassificacaoAvulsa & {
    confiancaNumerica?: number;
    custoEstimadoUsd?: number;
  };

  const classificarAvulsa = async (
    contaId: string,
    entrada: ClassificacaoAvulsaEntrada,
    opcoes: OpcoesClassificacaoAvulsa = {},
  ): Promise<ResultadoClassificacaoAvulsa> => {
    const consumirPlano = opcoes.consumirPlano !== false;
    const codigo = normalizarCodigoDoItem(entrada.tipo, entrada.codigo ?? null);
    if (codigo === undefined)
      throw new RequisicaoInvalida([
        { caminho: "codigo", mensagem: "Código inválido para o tipo." },
      ]);
    const itemSugestao = {
      descricao: entrada.descricao,
      unidade: entrada.unidade ?? "UN",
      ...(entrada.tipo === "servico" ? { nbs: codigo ?? undefined } : { ncm: codigo ?? undefined }),
    };

    if (codigo) {
      try {
        const { versao, candidatos } = await tabelas.candidatosDoCodigo({
          tipo: tipoDoCodigo(entrada.tipo),
          codigo,
        });
        const [unico] = candidatos;
        if (candidatos.length === 1 && unico) {
          if (consumirPlano) await planos.registrarConsumo(contaId, "classificacao");
          const sugestao = sugestaoAvulsaDe("regra", codigo, {
            versao,
            cClassTrib: unico,
            vinculada: true,
          });
          return {
            ...sugestao,
            baseLegal: {
              ...sugestao.baseLegal,
              trecho: await trechoDaRegra(unico.fundamentacaoLegal),
            },
          };
        }
      } catch (erro) {
        if (!(erro instanceof VersaoTabelasNaoEncontrada)) throw erro;
      }
    }

    const { id: versaoId } = await tabelas.resolverVersao({});
    const sugestao = await sugestaoIa().sugerirClassificacao(
      {
        contaId,
        empresaAtendidaId: contaId,
        item: itemSugestao,
        versaoTabelasId: versaoId,
      },
      opcoes.ia,
    );
    const ncmNbs = codigo ?? sugestao.ncm?.replace(/\D/g, "") ?? sugestao.nbs ?? "";
    if (!ncmNbs) throw new ItemSemCodigo();
    const resposta = await conferirNaVersao(
      ncmNbs.length === 9 ? "nbs" : "ncm",
      ncmNbs,
      sugestao.cClassTrib,
      versaoId,
    );
    if (!resposta) throw new CClassTribInexistente();
    if (consumirPlano) await planos.registrarConsumo(contaId, "classificacao");
    const motivoRevisao =
      sugestao.aRevisar && sugestao.motivoRevisao
        ? sugestao.motivoRevisao
        : sugestao.aRevisar
          ? "A validação da sugestão por IA pediu revisão humana."
          : null;
    return {
      ...sugestaoAvulsaDe("ia", ncmNbs, resposta, {
        aRevisarMotivo: motivoRevisao,
        justificativa: sugestao.justificativa,
        confianca: confiancaPorExtenso(sugestao.confianca),
        modelo: sugestao.modelo,
      }),
      confiancaNumerica: sugestao.confianca,
      custoEstimadoUsd: sugestao.custoEstimadoUsd,
    };
  };

  const avulsa = (contaId: string, entrada: ClassificacaoAvulsaEntrada) =>
    classificarAvulsa(contaId, entrada);

  const avaliarCaso = (contaId: string, entrada: ClassificacaoAvulsaEntrada) =>
    classificarAvulsa(contaId, entrada, {
      consumirPlano: false,
      ia: { ignorarOrcamento: true, registrarCusto: false },
    });

  const metricasIaNoPeriodo = async (periodo: string, fim: string) => {
    const [linha] = await db
      .select({
        sugestoes: count(),
        aRevisar: sql<number>`count(*) filter (where ${registro.aRevisarMotivo} is not null)`,
      })
      .from(registro)
      .where(
        and(
          eq(registro.origem, "ia"),
          sql`(timezone('America/Sao_Paulo', ${registro.em})::date >= ${periodo}::date)`,
          sql`(timezone('America/Sao_Paulo', ${registro.em})::date < ${fim}::date)`,
        ),
      );
    return {
      sugestoes: linha?.sugestoes ?? 0,
      aRevisar: Number(linha?.aRevisar ?? 0),
    };
  };

  return {
    obter,
    pedir,
    confirmar,
    reabrir,
    corrigir,
    revisar,
    atuais,
    contagensDaConta,
    exigirCodigoLivre,
    reavaliar,
    liberarParaExclusao,
    iniciarClassificarTodos,
    obterTarefaClassificarTodos,
    avulsa,
    avaliarCaso,
    metricasIaNoPeriodo,
  };
};

export type Classificacoes = ReturnType<typeof criarClassificacao>;
