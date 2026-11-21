import { afterAll, beforeAll, expect, it } from "vitest";
import { criarTabelas } from "../src/tabelas/servico.ts";
import { criarHarness } from "./harness/harness.ts";

// O mesmo cClassTrib com duas linhas: a vigente (art. 125) e uma que só começa no futuro (art. 409). A base legal
// mostrada tem de ser a vigente; antes, a escolha pela vigência mais recente trazia a futura.
const h = {} as Awaited<ReturnType<typeof criarHarness>>;
let versaoId = "";

beforeAll(async () => {
  Object.assign(h, await criarHarness());
  const [v] = await h.sql<{ id: string }[]>`
    insert into tabelas.versao (
      sequencia, rotulo, data_publicacao, codigo_receita, tag_origem, commit_origem, chave_origem, vigente, retrato_motor
    ) values (900, 'Versão teste vigência', '2026-11-09', 'V9999', 'teste', 'teste', 'teste:vigencia', false, '{}'::jsonb)
    returning id`;
  versaoId = v?.id ?? "";
  await h.sql`
    insert into tabelas.classificacao_tributaria (
      versao_id, codigo, descricao, descricao_busca, situacao_codigo, tipo_aliquota, fundamentacao_legal, inicio_vigencia
    ) values
      (${versaoId}, '299003', 'Alimentação humana (Anexo I)', 'alimentacao humana', '200', 'Padrão', 'Art. 125', '2026-01-01'),
      (${versaoId}, '299003', 'Remessa por conta e ordem', 'remessa', '200', 'Padrão', 'Art. 409, § 2º', '2099-01-01')`;
  await h.sql`
    insert into tabelas.ncm (versao_id, codigo, descricao, descricao_busca, inicio_vigencia)
    values (${versaoId}, '99011010', 'Leite de teste', 'leite de teste', '2022-04-01')`;
  await h.sql`
    insert into tabelas.vinculo_ncm_classificacao (versao_id, ncm, classificacao_codigo)
    values (${versaoId}, '99011010', '299003')`;
});
afterAll(() => h.encerrar());

it("escolhe a linha vigente hoje do cClassTrib, não a de vigência futura", async () => {
  const tabelas = criarTabelas({ sql: h.sql });
  const { cClassTrib } = await tabelas.obterCClassTrib({ codigo: "299003", versaoId });
  expect(cClassTrib?.fundamentacaoLegal).toBe("Art. 125");
  const { candidatos } = await tabelas.candidatosDoCodigo({
    tipo: "ncm",
    codigo: "99011010",
    versaoId,
  });
  expect(candidatos.map((c) => c.fundamentacaoLegal)).toEqual(["Art. 125"]);
});
