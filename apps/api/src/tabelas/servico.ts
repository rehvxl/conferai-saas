import type { VersaoTabelasResumo } from "@conferai/contratos";
import type { TabelasCbsIbs, TabelasSimples } from "@conferai/motor";
import type postgres from "postgres";
import { resolverVersao } from "./versao.ts";

type OpcoesDeVersao = { versaoId?: string; em?: string };

// Um cClassTrib como a tabela o traz: o CST é o da situação tributária dele.
export type CClassTribDaTabela = {
  codigo: string;
  descricao: string;
  cst: string;
  fundamentacaoLegal: string;
};
type LinhaDeCClassTrib = {
  codigo: string;
  descricao: string;
  situacao_codigo: string;
  fundamentacao_legal: string;
};
const paraCClassTrib = (l: LinhaDeCClassTrib): CClassTribDaTabela => ({
  codigo: l.codigo,
  descricao: l.descricao,
  cst: l.situacao_codigo,
  fundamentacaoLegal: l.fundamentacao_legal,
});

// Interface pública do módulo para os outros: quem precisa das tabelas de uma Versão (o motor recebe tabelas
// como parâmetro) pede aqui, nunca lê o schema `tabelas`.
export type Tabelas = {
  // A Versão pedida (`versaoId`), a vigente na data (`em`) ou a vigente.
  resolverVersao(opcoes: OpcoesDeVersao): Promise<VersaoTabelasResumo>;
  // Os cClassTrib que a Versão vincula a um NCM ou NBS: um só é a resposta única da regra.
  candidatosDoCodigo(
    opcoes: OpcoesDeVersao & { tipo: "ncm" | "nbs"; codigo: string },
  ): Promise<{ versao: VersaoTabelasResumo; candidatos: CClassTribDaTabela[] }>;
  // Um cClassTrib da Versão (`null` se ela não o tem).
  obterCClassTrib(
    opcoes: OpcoesDeVersao & { codigo: string },
  ): Promise<{ versao: VersaoTabelasResumo; cClassTrib: CClassTribDaTabela | null }>;
  // As tabelas do Simples Nacional da Versão, ou `null` se ela foi carregada sem elas.
  tabelasDoSimples(
    opcoes: OpcoesDeVersao,
  ): Promise<{ versao: VersaoTabelasResumo; tabelas: TabelasSimples | null }>;
  // Tabelas do regime regular (CBS, IBS e Imposto Seletivo) para o motor.
  tabelasDoMotor(
    opcoes: OpcoesDeVersao,
  ): Promise<{ versao: VersaoTabelasResumo; tabelas: TabelasCbsIbs }>;
};

// Um mesmo cClassTrib pode ter mais de uma linha (descrição e fundamentação diferentes, vigências diferentes):
// o 200003 vale pelo art. 125 desde 2026 e pelo art. 409, § 2º, só a partir de 2027. Vale a linha vigente hoje
// (Brasília); sem ela, a mais recente que já começou; só então uma futura.
const hojeEmBrasilia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export const criarTabelas = ({ sql }: { sql: postgres.Sql }): Tabelas => {
  const hoje = () => sql`${hojeEmBrasilia()}::date`;
  const vigenteHoje = (alias?: string) => {
    const p = alias ? sql.unsafe(`${alias}.`) : sql``;
    return sql`(${p}inicio_vigencia <= ${hojeEmBrasilia()}::date and (${p}fim_vigencia is null or ${p}fim_vigencia > ${hojeEmBrasilia()}::date))`;
  };
  return {
    resolverVersao: (opcoes) => resolverVersao(sql, opcoes),
    async candidatosDoCodigo({ tipo, codigo, ...opcoes }) {
      const versao = await resolverVersao(sql, opcoes);
      // A Classificação não tem data de operação: vale o retrato da Versão, e, entre linhas do mesmo código, a
      // vigente hoje.
      const linhas =
        tipo === "ncm"
          ? await sql<LinhaDeCClassTrib[]>`
            select distinct on (c.codigo) c.codigo, c.descricao, c.situacao_codigo, c.fundamentacao_legal
            from tabelas.vinculo_ncm_classificacao v
            join tabelas.classificacao_tributaria c
              on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
            where v.versao_id = ${versao.id} and v.ncm = ${codigo}
            order by c.codigo, ${vigenteHoje("c")} desc, (c.inicio_vigencia <= ${hoje()}) desc, c.inicio_vigencia desc`
          : await sql<LinhaDeCClassTrib[]>`
            select distinct on (c.codigo) c.codigo, c.descricao, c.situacao_codigo, c.fundamentacao_legal
            from tabelas.vinculo_nbs_classificacao v
            join tabelas.classificacao_tributaria c
              on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
            where v.versao_id = ${versao.id} and v.nbs = ${codigo}
            order by c.codigo, ${vigenteHoje("c")} desc, (c.inicio_vigencia <= ${hoje()}) desc, c.inicio_vigencia desc`;
      return { versao, candidatos: linhas.map(paraCClassTrib) };
    },
    async obterCClassTrib({ codigo, ...opcoes }) {
      const versao = await resolverVersao(sql, opcoes);
      const [linha] = await sql<LinhaDeCClassTrib[]>`
      select codigo, descricao, situacao_codigo, fundamentacao_legal
      from tabelas.classificacao_tributaria
      where versao_id = ${versao.id} and codigo = ${codigo}
      order by ${vigenteHoje()} desc, (inicio_vigencia <= ${hoje()}) desc, inicio_vigencia desc limit 1`;
      return { versao, cClassTrib: linha ? paraCClassTrib(linha) : null };
    },
    async tabelasDoSimples(opcoes) {
      const versao = await resolverVersao(sql, opcoes);
      // shortcut: lê e interpreta uns 1,5 MB de jsonb por chamada, sem cache; cachear por `versao.id` (imutável) se a rota esquentar.
      const [linha] = await sql<{ simples: TabelasSimples | null }[]>`
      select retrato_motor -> 'simples' as simples from tabelas.versao where id = ${versao.id}
    `;
      return { versao, tabelas: linha?.simples ?? null };
    },
    async tabelasDoMotor(opcoes) {
      const versao = await resolverVersao(sql, opcoes);
      const [linha] = await sql<{ retrato_motor: Record<string, unknown> }[]>`
      select retrato_motor from tabelas.versao where id = ${versao.id}
    `;
      const retrato = { ...(linha?.retrato_motor ?? {}) };
      delete retrato.simples;
      return { versao, tabelas: retrato as unknown as TabelasCbsIbs };
    },
  };
};
