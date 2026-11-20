import type postgres from "postgres";
import type { Tabelas } from "../src/tabelas/servico.ts";
import type { CasoGabarito } from "./tipos.ts";

const LIMITE_CORPUS = 25;
const LIMITE_AMBIGUOS = 15;

type LinhaUnica = {
  codigo: string;
  descricao: string;
  c_class_trib: string;
  cst: string;
};

const parseCodigoTrecho = (codigos: string[], prefixo: string) => {
  const achado = codigos.find((c) => c.startsWith(prefixo));
  if (!achado) return null;
  return achado.slice(prefixo.length).replace(/\D/g, "");
};

const normalizarNcm = (codigo: string) => codigo.replace(/\D/g, "").padStart(8, "0").slice(-8);

export const gerarGabaritoDasTabelas = async (
  sql: postgres.Sql,
  tabelas: Pick<Tabelas, "resolverVersao">,
): Promise<CasoGabarito[]> => {
  const { id: versaoId, rotulo } = await tabelas.resolverVersao({});

  const ncmsUnicos = await sql<LinhaUnica[]>`
    select
      v.ncm as codigo,
      max(n.descricao) as descricao,
      max(c.codigo) as c_class_trib,
      max(c.situacao_codigo) as cst
    from tabelas.vinculo_ncm_classificacao v
    join tabelas.ncm n
      on n.versao_id = v.versao_id and n.codigo = v.ncm
    join tabelas.classificacao_tributaria c
      on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
    where v.versao_id = ${versaoId}
    group by v.ncm
    having count(distinct v.classificacao_codigo) = 1
    order by v.ncm`;

  const casosRegra: CasoGabarito[] = ncmsUnicos.map((linha) => ({
    id: `regra-ncm-${linha.codigo}`,
    entrada: {
      descricao: linha.descricao,
      tipo: "mercadoria" as const,
      codigo: normalizarNcm(linha.codigo),
      unidade: "UN",
    },
    esperado: {
      cClassTrib: linha.c_class_trib,
      cst: linha.cst,
      ncmNbs: normalizarNcm(linha.codigo),
    },
    origem: `tabelas: NCM ${linha.codigo} com cClassTrib único (Versão ${rotulo})`,
    caminhoEsperado: "regra",
  }));

  const nbsUnicos = await sql<LinhaUnica[]>`
    select
      v.nbs as codigo,
      max(n.descricao) as descricao,
      max(c.codigo) as c_class_trib,
      max(c.situacao_codigo) as cst
    from tabelas.vinculo_nbs_classificacao v
    join tabelas.nbs n
      on n.versao_id = v.versao_id and n.codigo = v.nbs
    join tabelas.classificacao_tributaria c
      on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
    where v.versao_id = ${versaoId}
    group by v.nbs
    having count(distinct v.classificacao_codigo) = 1
    order by v.nbs
    limit 200`;

  const casosRegraNbs: CasoGabarito[] = nbsUnicos.map((linha) => ({
    id: `regra-nbs-${linha.codigo}`,
    entrada: {
      descricao: linha.descricao,
      tipo: "servico" as const,
      codigo: linha.codigo.replace(/\D/g, ""),
      unidade: "UN",
    },
    esperado: {
      cClassTrib: linha.c_class_trib,
      cst: linha.cst,
      ncmNbs: linha.codigo.replace(/\D/g, ""),
    },
    origem: `tabelas: NBS ${linha.codigo} com cClassTrib único (Versão ${rotulo})`,
    caminhoEsperado: "regra",
  }));

  await sql.unsafe("set search_path to corpus, public");
  const trechos = await sql<
    { trecho_id: string; texto: string; codigos: string[]; referencia_rotulo: string }[]
  >`
    select id as trecho_id, texto, codigos, referencia_rotulo
    from corpus.trecho
    where documento_id = 'lc214-compilado'
      and cardinality(codigos) >= 2
      and exists (
        select 1 from unnest(codigos) as c where c like 'NCM:%' or c ~ '^[0-9]{8}$'
      )
      and exists (
        select 1 from unnest(codigos) as c where c like 'cClassTrib:%' or c ~ '^[0-9]{6}$'
      )
    order by length(texto) asc
    limit ${LIMITE_CORPUS}`;

  const casosCorpus: CasoGabarito[] = [];
  for (const trecho of trechos) {
    const ncmRaw =
      parseCodigoTrecho(trecho.codigos, "NCM:") ??
      trecho.codigos.find((c) => /^\d{8}$/.test(c)) ??
      null;
    const cClass =
      parseCodigoTrecho(trecho.codigos, "cClassTrib:") ??
      trecho.codigos.find((c) => /^\d{6}$/.test(c)) ??
      null;
    if (!ncmRaw || !cClass) continue;

    const ncm = normalizarNcm(ncmRaw);
    const candidatos = await sql<{ cst: string }[]>`
      select c.situacao_codigo as cst
      from tabelas.vinculo_ncm_classificacao v
      join tabelas.classificacao_tributaria c
        on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
      where v.versao_id = ${versaoId} and v.ncm = ${ncm} and v.classificacao_codigo = ${cClass}
      limit 1`;
    const cst = candidatos[0]?.cst;
    if (!cst) continue;

    const descricao = trecho.texto.replace(/\s+/g, " ").trim().slice(0, 240);
    if (descricao.length < 20) continue;

    casosCorpus.push({
      id: `corpus-${trecho.trecho_id}`,
      entrada: { descricao, tipo: "mercadoria", unidade: "UN" },
      esperado: { cClassTrib: cClass, cst, ncmNbs: ncm },
      origem: `corpus LC 214 (${trecho.referencia_rotulo || trecho.trecho_id})`,
      caminhoEsperado: "ia",
    });
  }

  const ambiguos = await sql<{ ncm: string; descricao: string }[]>`
    select v.ncm, max(n.descricao) as descricao
    from tabelas.vinculo_ncm_classificacao v
    join tabelas.ncm n on n.versao_id = v.versao_id and n.codigo = v.ncm
    where v.versao_id = ${versaoId}
    group by v.ncm
    having count(distinct v.classificacao_codigo) > 1
    order by random()
    limit ${LIMITE_AMBIGUOS}`;

  const casosAmbiguos: CasoGabarito[] = [];
  for (const linha of ambiguos) {
    const [principal] = await sql<{ codigo: string; cst: string }[]>`
      select c.codigo, c.situacao_codigo as cst
      from tabelas.vinculo_ncm_classificacao v
      join tabelas.classificacao_tributaria c
        on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
      where v.versao_id = ${versaoId} and v.ncm = ${linha.ncm}
      order by c.codigo
      limit 1`;
    if (!principal) continue;
    casosAmbiguos.push({
      id: `ambiguo-ncm-${linha.ncm}`,
      entrada: {
        descricao: linha.descricao,
        tipo: "mercadoria",
        codigo: normalizarNcm(linha.ncm),
        unidade: "UN",
      },
      esperado: {
        cClassTrib: principal.codigo,
        cst: principal.cst,
        ncmNbs: normalizarNcm(linha.ncm),
      },
      origem: `tabelas: NCM ${linha.ncm} com múltiplos cClassTrib (referência: primeiro vínculo ${principal.codigo})`,
      caminhoEsperado: "ia",
    });
  }

  return [...casosRegra, ...casosRegraNbs, ...casosCorpus, ...casosAmbiguos];
};
