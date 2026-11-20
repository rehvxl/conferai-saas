import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroDaApi } from "./api";
import { formatarCodigo } from "./formatar";
import {
  compararVersoes,
  consultarTabela,
  dataDaUrl,
  estadoDaSincronizacao,
  historicoDoCodigo,
  listarVersoes,
  obterCodigo,
  resolverVersaoEm,
  tratarBusca,
  versaoDaUrl,
} from "./tabelas";

const versao = {
  id: "829a88d2-af99-47c4-b161-8d36d79095a8",
  rotulo: "Versão 00",
  sequencia: 0,
  dataPublicacao: "2026-11-09",
  codigoReceita: "V0073",
  vigente: true,
};
const paginacao = { pagina: 1, tamanhoPagina: 20, totalItens: 1, totalPaginas: 1 };

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
const problema = (status: number, codigo: string) =>
  json({ type: `urn:conferai:problema:${codigo}`, title: "x", status, codigo }, status);

const resposta = vi.fn<(url: URL) => Response | Promise<Response>>();
vi.stubGlobal("fetch", (url: URL) => Promise.resolve(resposta(url)));
afterEach(() => resposta.mockReset());

describe("parâmetros da URL", () => {
  it("ignoram o que é inválido, sem erro de página", () => {
    expect(versaoDaUrl("T-0042")).toBeUndefined();
    expect(versaoDaUrl(versao.id)).toBe(versao.id);
    expect(dataDaUrl("ontem")).toBeUndefined();
    expect(dataDaUrl("2026-13-40")).toBeUndefined();
    expect(dataDaUrl("2026-11-15")).toBe("2026-11-15");
  });

  it("busca por código procura pelos dígitos; texto fica como está", () => {
    expect(tratarBusca(" 0401.10 ")).toBe("040110");
    expect(tratarBusca("1.0105 21")).toBe("1010521");
    expect(tratarBusca(" leite UHT ")).toBe("leite UHT");
    expect(tratarBusca("  ")).toBeUndefined();
    expect(tratarBusca("..")).toBeUndefined();
  });

  it("formata NCM e NBS, deixa o resto", () => {
    expect(formatarCodigo("ncm", "04011010")).toBe("0401.10.10");
    expect(formatarCodigo("nbs", "101011100")).toBe("1.0101.11.00");
    expect(formatarCodigo("ncm", "0401")).toBe("0401");
    expect(formatarCodigo("cclasstrib", "200003")).toBe("200003");
  });
});

describe("estado da sincronização", () => {
  it("diz se avisa e desde quando, na data civil de Brasília", async () => {
    resposta.mockReturnValue(
      json({
        ultimaSincronizacaoEm: "2026-11-20T01:30:00.000Z",
        ultimaFalhaEm: null,
        desatualizada: true,
      }),
    );
    expect(await estadoDaSincronizacao()).toEqual({ desatualizada: true, desde: "19/11/2026" });
  });

  it("sem sincronização registrada, não inventa data", async () => {
    resposta.mockReturnValue(
      json({ ultimaSincronizacaoEm: null, ultimaFalhaEm: null, desatualizada: false }),
    );
    expect(await estadoDaSincronizacao()).toEqual({ desatualizada: false, desde: "sem registro" });
  });
});

describe("consulta à API", () => {
  it("lista Versões da mais nova para a mais antiga, com a data formatada", async () => {
    resposta.mockReturnValue(
      json({
        versoes: [
          versao,
          {
            ...versao,
            id: "0f7f0c1e-0d5e-4d0c-9d57-2a6a8f6f5b11",
            sequencia: 1,
            rotulo: "Versão 01",
          },
        ],
      }),
    );
    const v = await listarVersoes();
    expect(v.map((x) => x.rotulo)).toEqual(["Versão 01", "Versão 00"]);
    expect(v[1]?.data).toBe("09/11/2026");
  });

  it("tira marcação da descrição e a vigência sem fim (9999) da tela", async () => {
    resposta.mockReturnValue(
      json({
        versao,
        paginacao,
        itens: [
          {
            codigo: "04011010",
            descricao: "Leite UHT (<i>Ultra High Temperature</i>)",
            vigencia: { inicioVigencia: "2022-04-01", fimVigencia: "9999-12-31" },
            fundamentacaoLegalResumo: null,
          },
        ],
      }),
    );
    const r = await consultarTabela("ncm", { q: "0401.10", pagina: 2 });
    expect(r.pagina.linhas[0]).toMatchObject({
      descricao: "Leite UHT (Ultra High Temperature)",
      vigenteDesde: "2022-04-01",
      vigenteAte: undefined,
    });
    const url = resposta.mock.calls[0]?.[0];
    expect(url?.pathname).toBe("/tabelas/ncm");
    expect(Object.fromEntries(url?.searchParams ?? [])).toMatchObject({
      busca: "040110",
      pagina: "2",
    });
  });

  it("Versão pedida que não existe vale a vigente", async () => {
    resposta
      .mockReturnValueOnce(problema(404, "versao_tabelas_nao_encontrada"))
      .mockReturnValueOnce(json({ versao, paginacao: { ...paginacao, totalItens: 0 }, itens: [] }));
    const r = await consultarTabela("cst", { versaoId: versao.id });
    expect(r.pagina.total).toBe(0);
    expect(resposta.mock.calls[1]?.[0]?.searchParams.has("versaoId")).toBe(false);
  });

  it("detalhe de cClassTrib traz alíquotas e fundamentação; código ausente vira null", async () => {
    resposta.mockReturnValueOnce(
      json({
        versao,
        codigo: "200003",
        descricao: "Remessa",
        situacaoCodigo: "200",
        situacaoDescricao: "Alíquota reduzida",
        tipoAliquota: "Padrão",
        fundamentacaoLegal: "Art. 409, § 2º",
        vigencia: { inicioVigencia: "2027-01-01", fimVigencia: null },
        aliquotas: [
          {
            tributo: "cbs",
            valor: "0.9000",
            vigencia: { inicioVigencia: "2026-01-01", fimVigencia: null },
          },
          {
            tributo: "ibs_estadual",
            valor: null,
            vigencia: { inicioVigencia: "2026-01-01", fimVigencia: null },
          },
        ],
      }),
    );
    const r = await obterCodigo("cclasstrib", "200003", {});
    expect(r?.codigo.fundamentacaoLegal).toBe("Art. 409, § 2º");
    expect(r?.codigo.regras).toEqual([
      { rotulo: "CST", valor: "200, Alíquota reduzida" },
      { rotulo: "Tipo de alíquota", valor: "Padrão" },
      { rotulo: "CBS, desde 01/01/2026", valor: "0,9000%" },
      { rotulo: "IBS estadual, desde 01/01/2026", valor: "Sem alíquota publicada" },
    ]);
    resposta.mockReturnValueOnce(problema(404, "codigo_tabela_nao_encontrado"));
    expect(await obterCodigo("ncm", "99999999", {})).toBeNull();
  });

  it("data antes da primeira Versão resolve para null", async () => {
    resposta.mockReturnValueOnce(problema(404, "versao_tabelas_inexistente_para_data"));
    expect(await resolverVersaoEm("2020-01-01")).toBeNull();
  });

  it("API fora do ar, erro 500 e resposta fora do contrato viram erro", async () => {
    resposta.mockImplementationOnce(() => {
      throw new TypeError("fetch failed");
    });
    await expect(listarVersoes()).rejects.toMatchObject({ status: 0, codigo: "api_indisponivel" });
    resposta.mockReturnValueOnce(new Response("<html>", { status: 502 }));
    await expect(listarVersoes()).rejects.toBeInstanceOf(ErroDaApi);
    resposta.mockReturnValueOnce(json({ versoes: [{ id: "x" }] }));
    await expect(listarVersoes()).rejects.toThrow();
  });
});

describe("comparar Versões e histórico de um código", () => {
  const nova = {
    ...versao,
    id: "0f7f0c1e-0d5e-4d0c-9d57-2a6a8f6f5b11",
    sequencia: 1,
    rotulo: "Versão 01",
    vigente: false,
  };
  const totais = (a: number, r: number, l: number) => ({
    acrescentados: a,
    removidos: r,
    alterados: l,
  });

  it("junta as tabelas e conta o que a API listou, avisando das listas parciais", async () => {
    resposta.mockReturnValueOnce(
      json({
        de: versao,
        para: nova,
        totais: totais(1, 1, 1),
        tabelas: [
          {
            tabela: "ncm",
            totais: totais(1, 1, 1),
            truncado: true,
            mudancas: [
              {
                codigo: "01012100",
                tipo: "alterado",
                descricao: "Reprodutores de raça pura",
                campos: [
                  {
                    rotulo: "Descrição",
                    antes: "Reprodutores",
                    depois: "Reprodutores de raça pura",
                  },
                  { rotulo: "Vigente até", antes: null, depois: "31/12/2026" },
                ],
              },
              { codigo: "01012900", tipo: "removido", descricao: "Outros", campos: [] },
              { codigo: "01013000", tipo: "acrescentado", descricao: "Cavalos", campos: [] },
            ],
          },
          { tabela: "cst", totais: totais(0, 0, 0), truncado: false, mudancas: [] },
        ],
      }),
    );
    const r = await compararVersoes(versao.id, nova.id);
    expect(resposta.mock.calls[0]?.[0]?.search).toBe(`?de=${versao.id}&para=${nova.id}`);
    expect(r.de.rotulo).toBe("Versão 00");
    expect(r.totais).toEqual(totais(1, 1, 1));
    expect(r.truncadas).toEqual(["ncm"]);
    expect(r.mudancas).toEqual([
      {
        tabela: "ncm",
        codigo: "01012100",
        tipo: "alterado",
        antes: "Descrição: Reprodutores",
        depois: "Descrição: Reprodutores de raça pura; Vigente até: 31/12/2026",
      },
      { tabela: "ncm", codigo: "01012900", tipo: "removido", antes: "Outros", depois: undefined },
      {
        tabela: "ncm",
        codigo: "01013000",
        tipo: "acrescentado",
        antes: undefined,
        depois: "Cavalos",
      },
    ]);
  });

  it("histórico traz a Versão, a anterior e o que mudou; código sem Versão vira lista vazia", async () => {
    resposta.mockReturnValueOnce(
      json({
        codigo: "01013000",
        mudancas: [
          {
            codigo: "01013000",
            tipo: "alterado",
            descricao: "Cavalos de sela",
            campos: [{ rotulo: "Descrição", antes: "Cavalos", depois: "Cavalos de sela" }],
            versao: nova,
            versaoAnterior: versao,
          },
        ],
      }),
    );
    const h = await historicoDoCodigo("ncm", "01013000");
    expect(h).toEqual([
      {
        versao: expect.objectContaining({ rotulo: "Versão 01", data: "09/11/2026" }),
        versaoAnteriorId: versao.id,
        tipo: "alterado",
        campos: [{ rotulo: "Descrição", antes: "Cavalos", depois: "Cavalos de sela" }],
      },
    ]);
    expect(resposta.mock.calls[0]?.[0]?.pathname).toBe("/tabelas/ncm/01013000/historico");

    resposta.mockReturnValueOnce(problema(404, "codigo_tabela_nao_encontrado"));
    expect(await historicoDoCodigo("cclasstrib", "999999")).toEqual([]);
    expect(resposta.mock.calls[1]?.[0]?.pathname).toBe("/tabelas/c-class-trib/999999/historico");
  });
});
