import {
  type DadosConsulta,
  extrairDadosConsulta,
  metadadosVersaoOficial,
} from "@conferai/motor/oraculo/extracao";
import type postgres from "postgres";
import { enfileirarAvisosNovaVersao } from "../avisos/enfileirar.ts";
import { extrairRetrato, type RetratoMotor } from "./retrato.ts";
import { normalizarBusca, rotuloVersao } from "./util.ts";

export type OpcoesGravacaoVersao = {
  // A sincronização calcula o diff e enfileira avisos logo depois; evita duplicar o job.
  naoPublicarAvisos?: boolean;
};

const LOTE = 800;

const tributoParaChave = (tributoId: number): "cbs" | "ibs_estadual" | "ibs_municipal" | null => {
  if (tributoId === 2) return "cbs";
  if (tributoId === 3) return "ibs_estadual";
  if (tributoId === 4) return "ibs_municipal";
  return null;
};

export type ResultadoCargaInicial =
  | { criada: true; versaoId: string; rotulo: string }
  | { criada: false; versaoId: string; rotulo: string };

export type MetadadosGravacaoVersao = {
  codigoReceita: string;
  dataPublicacao: string;
  tagOrigem: string;
  commitOrigem: string;
  chaveOrigem: string;
};

export const gravarVersaoDeConsulta = async (
  sql: postgres.Sql,
  consulta: DadosConsulta,
  retratoMotor: RetratoMotor,
  meta: MetadadosGravacaoVersao,
  opcoes?: OpcoesGravacaoVersao,
): Promise<ResultadoCargaInicial> => {
  const [existente] = await sql<{ id: string; rotulo: string }[]>`
    select id, rotulo from tabelas.versao where chave_origem = ${meta.chaveOrigem}
  `;
  if (existente) {
    // Exceção à imutabilidade (docs/arquitetura/tabelas.md): Versão gravada antes das tabelas do Simples
    // Nacional só ganha a chave `simples`, e só se ela faltar e a origem for a mesma. `||` acrescenta a chave e
    // o `not ?` impede de sobrescrevê-la: nada do que já estava gravado muda.
    if (retratoMotor.simples) {
      await sql`
        update tabelas.versao
        set retrato_motor = retrato_motor || ${JSON.stringify({ simples: retratoMotor.simples })}::jsonb
        where id = ${existente.id} and chave_origem = ${meta.chaveOrigem}
          and not (retrato_motor ? 'simples')
      `;
    }
    return { criada: false, versaoId: existente.id, rotulo: existente.rotulo };
  }
  const [ultima] = await sql<{ sequencia: number | null }[]>`
    select max(sequencia) as sequencia from tabelas.versao
  `;
  const sequencia = (ultima?.sequencia ?? -1) + 1;
  const rotulo = rotuloVersao(sequencia);

  const fundamentacaoPorClassificacao = new Map(
    consulta.classificacoesTributarias.map((c) => [c.codigo, c.fundamentacaoLegal]),
  );

  const primeiraFundamentacaoNcm = new Map<string, string>();
  for (const v of consulta.vinculosNcmClassificacao) {
    if (!primeiraFundamentacaoNcm.has(v.ncm)) {
      const f = fundamentacaoPorClassificacao.get(v.classificacaoCodigo);
      if (f) primeiraFundamentacaoNcm.set(v.ncm, f);
    }
  }
  const primeiraFundamentacaoNbs = new Map<string, string>();
  for (const v of consulta.vinculosNbsClassificacao) {
    if (!primeiraFundamentacaoNbs.has(v.nbs)) {
      const f = fundamentacaoPorClassificacao.get(v.classificacaoCodigo);
      if (f) primeiraFundamentacaoNbs.set(v.nbs, f);
    }
  }

  const codigoPorClassificacaoId = new Map(
    retratoMotor.classificacoes.map((c) => [c.id, c.codigo]),
  );

  const aliquotas: {
    classificacaoCodigo: string;
    tributo: string;
    valor: string | null;
    inicioVigencia: string;
    fimVigencia: string | null;
  }[] = [];

  for (const a of retratoMotor.aliquotasAdValorem) {
    const codigo = codigoPorClassificacaoId.get(a.classificacaoId);
    const tributo = tributoParaChave(a.tributoId);
    if (!codigo || !tributo) continue;
    aliquotas.push({
      classificacaoCodigo: codigo,
      tributo,
      valor: a.valor,
      inicioVigencia: a.inicioVigencia,
      fimVigencia: a.fimVigencia,
    });
  }

  const [versaoAnterior] = await sql<{ id: string }[]>`
    select id from tabelas.versao where vigente limit 1
  `;

  let versaoId = "";

  await sql.begin(async (tx) => {
    await tx`update tabelas.versao set vigente = false where vigente`;

    const [inserida] = await tx<{ id: string }[]>`
      insert into tabelas.versao (
        sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem,
        chave_origem, vigente, retrato_motor
      ) values (
        ${sequencia},
        ${rotulo},
        ${meta.dataPublicacao},
        ${meta.codigoReceita},
        ${meta.tagOrigem},
        ${meta.commitOrigem},
        ${meta.chaveOrigem},
        true,
        ${JSON.stringify(retratoMotor)}
      )
      returning id
    `;
    if (!inserida) throw new Error("falha ao gravar a Versão das tabelas");
    versaoId = inserida.id;

    for (let i = 0; i < consulta.ncms.length; i += LOTE) {
      const parte = consulta.ncms.slice(i, i + LOTE);
      await tx`
        insert into tabelas.ncm ${tx(
          parte.map((n) => ({
            versao_id: versaoId,
            codigo: n.codigo,
            descricao: n.descricao,
            descricao_busca: normalizarBusca(n.descricao),
            inicio_vigencia: n.inicioVigencia,
            fim_vigencia: n.fimVigencia,
            fundamentacao_legal_resumo: primeiraFundamentacaoNcm.get(n.codigo) ?? null,
          })),
          "versao_id",
          "codigo",
          "descricao",
          "descricao_busca",
          "inicio_vigencia",
          "fim_vigencia",
          "fundamentacao_legal_resumo",
        )}
      `;
    }

    for (let i = 0; i < consulta.nbs.length; i += LOTE) {
      const parte = consulta.nbs.slice(i, i + LOTE);
      await tx`
        insert into tabelas.nbs ${tx(
          parte.map((n) => ({
            versao_id: versaoId,
            codigo: n.codigo,
            descricao: n.descricao,
            descricao_busca: normalizarBusca(n.descricao),
            lc116: n.lc116,
            inicio_vigencia: n.inicioVigencia,
            fim_vigencia: n.fimVigencia,
            fundamentacao_legal_resumo: primeiraFundamentacaoNbs.get(n.codigo) ?? null,
          })),
          "versao_id",
          "codigo",
          "descricao",
          "descricao_busca",
          "lc116",
          "inicio_vigencia",
          "fim_vigencia",
          "fundamentacao_legal_resumo",
        )}
      `;
    }

    await tx`
      insert into tabelas.situacao_tributaria ${tx(
        consulta.situacoesTributarias.map((s) => ({
          versao_id: versaoId,
          codigo: s.codigo,
          descricao: s.descricao,
          descricao_busca: normalizarBusca(s.descricao),
          inicio_vigencia: s.inicioVigencia,
          fim_vigencia: s.fimVigencia,
        })),
        "versao_id",
        "codigo",
        "descricao",
        "descricao_busca",
        "inicio_vigencia",
        "fim_vigencia",
      )}
    `;

    await tx`
      insert into tabelas.classificacao_tributaria ${tx(
        consulta.classificacoesTributarias.map((c) => ({
          versao_id: versaoId,
          codigo: c.codigo,
          descricao: c.descricao,
          descricao_busca: normalizarBusca(c.descricao),
          situacao_codigo: c.situacaoCodigo,
          tipo_aliquota: c.tipoAliquota,
          fundamentacao_legal: c.fundamentacaoLegal,
          inicio_vigencia: c.inicioVigencia,
          fim_vigencia: c.fimVigencia,
        })),
        "versao_id",
        "codigo",
        "descricao",
        "descricao_busca",
        "situacao_codigo",
        "tipo_aliquota",
        "fundamentacao_legal",
        "inicio_vigencia",
        "fim_vigencia",
      )}
    `;

    await tx`
      insert into tabelas.vinculo_ncm_classificacao ${tx(
        consulta.vinculosNcmClassificacao.map((v) => ({
          versao_id: versaoId,
          ncm: v.ncm,
          classificacao_codigo: v.classificacaoCodigo,
        })),
        "versao_id",
        "ncm",
        "classificacao_codigo",
      )}
    `;

    if (consulta.vinculosNbsClassificacao.length > 0) {
      await tx`
        insert into tabelas.vinculo_nbs_classificacao ${tx(
          consulta.vinculosNbsClassificacao.map((v) => ({
            versao_id: versaoId,
            nbs: v.nbs,
            classificacao_codigo: v.classificacaoCodigo,
          })),
          "versao_id",
          "nbs",
          "classificacao_codigo",
        )}
      `;
    }

    for (let i = 0; i < aliquotas.length; i += LOTE) {
      const parte = aliquotas.slice(i, i + LOTE);
      await tx`
        insert into tabelas.aliquota_classificacao ${tx(
          parte.map((a) => ({
            versao_id: versaoId,
            classificacao_codigo: a.classificacaoCodigo,
            tributo: a.tributo,
            valor: a.valor,
            inicio_vigencia: a.inicioVigencia,
            fim_vigencia: a.fimVigencia,
          })),
          "versao_id",
          "classificacao_codigo",
          "tributo",
          "valor",
          "inicio_vigencia",
          "fim_vigencia",
        )}
      `;
    }
  });

  if (!opcoes?.naoPublicarAvisos && versaoAnterior) {
    await enfileirarAvisosNovaVersao(sql, {
      versaoNovaId: versaoId,
      versaoAnteriorId: versaoAnterior.id,
    });
  }

  return { criada: true, versaoId, rotulo };
};

export const carregarVersaoOficial = async (
  sql: postgres.Sql,
  caminhoDbOficial: string,
): Promise<ResultadoCargaInicial> => {
  const metaOraculo = metadadosVersaoOficial();
  const consulta = extrairDadosConsulta(caminhoDbOficial);
  const chaveOrigem = `rtc:${metaOraculo.tagOrigem}:${metaOraculo.commitOrigem}:${consulta.versaoBanco}`;
  const retratoMotor = extrairRetrato(caminhoDbOficial);
  return gravarVersaoDeConsulta(sql, consulta, retratoMotor, {
    codigoReceita: consulta.versaoBanco,
    dataPublicacao: consulta.dataVersaoBanco,
    tagOrigem: metaOraculo.tagOrigem,
    commitOrigem: metaOraculo.commitOrigem,
    chaveOrigem,
  });
};
