import type { VersaoTabelasResumo } from "@conferai/contratos";
import type { TabelasSimples } from "@conferai/motor";
import type postgres from "postgres";
import { resolverVersao } from "./versao.ts";

type OpcoesDeVersao = { versaoId?: string; em?: string };

// Interface pública do módulo para os outros: quem precisa das tabelas de uma Versão (o motor recebe tabelas
// como parâmetro) pede aqui, nunca lê o schema `tabelas`.
export type Tabelas = {
  // A Versão pedida (`versaoId`), a vigente na data (`em`) ou a vigente.
  resolverVersao(opcoes: OpcoesDeVersao): Promise<VersaoTabelasResumo>;
  // As tabelas do Simples Nacional da Versão, ou `null` se ela foi carregada sem elas.
  tabelasDoSimples(
    opcoes: OpcoesDeVersao,
  ): Promise<{ versao: VersaoTabelasResumo; tabelas: TabelasSimples | null }>;
};

export const criarTabelas = ({ sql }: { sql: postgres.Sql }): Tabelas => ({
  resolverVersao: (opcoes) => resolverVersao(sql, opcoes),
  async tabelasDoSimples(opcoes) {
    const versao = await resolverVersao(sql, opcoes);
    // shortcut: lê e interpreta uns 1,5 MB de jsonb por chamada, sem cache; cachear por `versao.id` (imutável) se a rota esquentar.
    const [linha] = await sql<{ simples: TabelasSimples | null }[]>`
      select retrato_motor -> 'simples' as simples from tabelas.versao where id = ${versao.id}
    `;
    return { versao, tabelas: linha?.simples ?? null };
  },
});
