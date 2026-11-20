import { describe, expect, it } from "vitest";
import {
  AVISO_PGDAS_D,
  buscarAtividade,
  calcularSimples,
  consultarClassificacao,
  EntradaRecusada,
  listarAtividades,
  type OperacaoSimples,
  OperacaoSimplesRecusada,
} from "../../src/index.ts";
import { LINHA, tabelasMinimas } from "./tabelasMinimas.ts";

const aberta = { inicioVigencia: "2027-01-01", fimVigencia: null } as const;

const nfe = (
  itens: OperacaoSimples["itens"],
  extra: Partial<OperacaoSimples> = {},
): OperacaoSimples => ({
  id: "1",
  versao: "1",
  data: "2027-03-10",
  tpDoc: "55",
  CRT: "1",
  aliquotasEfetivas: LINHA,
  itens,
  ...extra,
});
const item = {
  numero: 1,
  cAtivSN: "01",
  cClassTrib: "000001",
  baseCalculo: "1000.00",
  valorImpostoSeletivo: "0.00",
};
const nfse = (
  itens: OperacaoSimples["itens"],
  extra: Partial<OperacaoSimples> = {},
): OperacaoSimples => ({
  id: "1",
  versao: "1",
  data: "2027-03-10",
  tpDoc: "91",
  opSimpNac: "3",
  regApIBSCBSSN: "1",
  regApTribSN: "1",
  aliquotasEfetivas: LINHA,
  itens,
  ...extra,
});

describe("cálculo do Simples Nacional", () => {
  it("calcula CBS e IBS com a alíquota efetiva informada (exemplo conferido com o JAR)", () => {
    const r = calcularSimples(nfe([item]), tabelasMinimas());
    expect(r.objetos[0]?.tribCalc).toMatchObject({
      vRBSNitem: "1000.00",
      vBC: "1000.00",
      pCBSSN: "1.1612",
      vCBSSN: "11.61",
      pIBSSN: "0.0129",
      vIBSSN: "0.13",
      totalItem: "11.74",
    });
    expect(r.objetos[0]?.tribCalc?.memoriaCalculo?.cbs).toBe(
      "Receita bruta do Simples Nacional de R$ 1.000,00 (Receita bruta - interna). A base de cálculo utilizada é de R$ 1.000,00, com alíquota efetiva de 1,1612%. Valor devido de R$ 11,61 e pendente/suspenso de R$ 0,00.",
    );
    expect(r.total).toMatchObject({
      vCBSSNtot: "11.61",
      vIBSSNtot: "0.13",
      totalTributos: "11.74",
    });
    expect(r.versaoTabelas).toBe("V-teste");
  });

  it("deixa explícito, em todo resultado, que a alíquota efetiva do PGDAS-D não é coberta", () => {
    const calculado = calcularSimples(nfe([item]), tabelasMinimas());
    const somenteReceita = calcularSimples(nfe([item], { tpRegimeIBSCBS: "1" }), tabelasMinimas());
    for (const r of [calculado, somenteReceita]) {
      expect(r.pgdasD).toEqual({ aliquotaEfetivaCoberta: false, aviso: AVISO_PGDAS_D });
    }
    expect(AVISO_PGDAS_D).toContain("PGDAS-D");
    expect(somenteReceita.objetos[0]?.estadoItem).toBe("NAO_CALCULADO");
    expect(somenteReceita.resolucaoAliquotas).toBeUndefined();
  });

  it("usa a linha do tipo de receita do documento antes da padrão (NFS-e: fator 0)", () => {
    const t = tabelasMinimas({
      tiposDfeClassificacao: [
        { classificacaoId: 2, tipoDfeId: 1, ...aberta },
        { classificacaoId: 2, tipoDfeId: 2, ...aberta },
      ],
    });
    const nota = calcularSimples(nfe([{ ...item, cClassTrib: "000002" }]), t);
    const servico = calcularSimples(
      nfse([{ ...item, cAtivSN: "07", cClassTrib: "000002", tribISSQN: "1", tpRetISSQN: "1" }]),
      t,
    );
    expect(nota.objetos[0]?.tribCalc).toMatchObject({ vBC: "500.00", vCBSSN: "5.81" });
    expect(servico.objetos[0]?.tribCalc).toMatchObject({ vBC: "0.00", vCBSSN: "0.00" });
  });

  it("recusa o regime cuja linha de apuração saiu da vigência, mesmo com enquadramento vigente", () => {
    const t = tabelasMinimas();
    const [pleno, ...resto] = t.regimes;
    if (!pleno) throw new Error("fixture");
    const encerrado = tabelasMinimas({
      regimes: [{ ...pleno, fimVigencia: "2027-03-09" }, ...resto],
    });
    expect(() => calcularSimples(nfe([item]), encerrado)).toThrow(OperacaoSimplesRecusada);
    try {
      calcularSimples(nfe([item]), encerrado);
    } catch (e) {
      expect((e as OperacaoSimplesRecusada).erros[0]?.code).toBe("VSN-019");
    }
  });

  it("não admite a atividade cujo vínculo com o documento deixou de valer na data", () => {
    const t = tabelasMinimas({
      tiposDfeAtividade: [
        { atividadeId: 1, tipoDfeId: 1, inicioVigencia: "2027-01-01", fimVigencia: "2027-03-09" },
      ],
    });
    const r = calcularSimples(nfe([item]), t);
    expect(r.objetos[0]?.motivoEstado?.codigo).toBe("CATIVSN_INADMISSIVEL_NO_DOCUMENTO");
    expect(r.objetos[0]?.motivoEstado?.descricao).toContain("NF-e (tpDoc 55)");
  });

  it("recusa a operação sem transição de compra governamental vigente (VSN-025)", () => {
    const t = tabelasMinimas({
      transicoesCompraGov: [{ fator: "0.1", inicioVigencia: "2030-01-01", fimVigencia: null }],
    });
    expect(() => calcularSimples(nfe([item], { tpEnteGov: "2" }), t)).toThrow(/1 erro/);
    // A União não usa o fator: a regra é estrutural.
    expect(calcularSimples(nfe([item], { tpEnteGov: "1" }), t).objetos[0]?.tribCalc).toMatchObject({
      pCBSSN: "1.1741",
      pIBSSN: "0.00",
    });
  });

  it("usa a transição de início mais recente quando duas vigências se sobrepõem", () => {
    const t = tabelasMinimas({
      transicoesCompraGov: [
        { fator: "0.1", inicioVigencia: "2027-01-01", fimVigencia: null },
        { fator: "0.5", inicioVigencia: "2027-03-01", fimVigencia: null },
      ],
    });
    const r = calcularSimples(nfe([item], { tpEnteGov: "2" }), t);
    // pCBS' = (1 − 0,5) × 1,1612 e pIBS' = 0,0129 + 0,5 × 1,1612.
    expect(r.objetos[0]?.tribCalc).toMatchObject({ pCBSSN: "0.5806", pIBSSN: "0.5935" });
  });

  it("marca o item sem efeito do tipo de receita vigente (VSN-026) em vez de assumir comportamento", () => {
    const t = tabelasMinimas({ tiposReceitaBruta: [] });
    const r = calcularSimples(nfe([item]), t);
    expect(r.objetos[0]).toMatchObject({ estadoItem: "INCONSISTENCIA_ENTRADA" });
    expect(r.objetos[0]?.erros?.[0]?.code).toBe("VSN-026");
  });

  it("não marca como não implementado o tratamento com ajuste que já saiu da vigência (VSN-027)", () => {
    const base = {
      tratamentosClassificacoes: [{ classificacaoId: 1, tratamentoId: 9, ...aberta }],
    };
    const vigente = tabelasMinimas({
      ...base,
      tratamentos: [{ id: 9, possuiAjuste: true, ...aberta }],
    });
    const encerrado = tabelasMinimas({
      ...base,
      tratamentos: [
        { id: 9, possuiAjuste: true, inicioVigencia: "2027-01-01", fimVigencia: "2027-03-09" },
      ],
    });
    expect(calcularSimples(nfe([item]), vigente).objetos[0]?.estadoItem).toBe("NAO_IMPLEMENTADO");
    expect(calcularSimples(nfe([item]), encerrado).objetos[0]?.estadoItem).toBe("CALCULADO");
  });

  it("mantém o texto da alíquota recebida na resolução, sem os zeros à esquerda", () => {
    const linha = { ...LINHA, anexoI: { pCBSSN: "007.5000", pIBSSN: "0.0260" } };
    const r = calcularSimples(nfe([item], { aliquotasEfetivas: linha }), tabelasMinimas());
    expect(r.resolucaoAliquotas?.itens[0]).toMatchObject({
      pCBSSN: "7.5000",
      pIBSSN: "0.0260",
      motivo: "RESOLVIDA",
    });
  });

  it("pede o fator r na atividade que depende dele (VSN-040) e escolhe o anexo por ele", () => {
    const servico = { ...item, cAtivSN: "09", tribISSQN: "1", tpRetISSQN: "1" };
    const semFator = calcularSimples(
      nfse([servico], { aliquotasEfetivas: { ...LINHA, fatorR: null } }),
      tabelasMinimas(),
    );
    expect(semFator.objetos[0]?.erros?.[0]?.code).toBe("VSN-040");
    const comFator = calcularSimples(
      nfse([servico], { aliquotasEfetivas: { ...LINHA, fatorR: true } }),
      tabelasMinimas(),
    );
    expect(comFator.resolucaoAliquotas?.itens[0]?.anexoAplicado).toBe("III");
  });
});

describe("consulta de atividades", () => {
  it("ordena os documentos admissíveis como números, não como texto", () => {
    const t = tabelasMinimas({
      tiposDfe: [
        {
          id: 7,
          tipo: 100,
          sigla: "X",
          permiteNcmZero: false,
          possuiTratamentoCalculadora: true,
          ...aberta,
        },
        {
          id: 8,
          tipo: 9,
          sigla: "Y",
          permiteNcmZero: false,
          possuiTratamentoCalculadora: true,
          ...aberta,
        },
      ],
      tiposDfeAtividade: [
        { atividadeId: 1, tipoDfeId: 7, ...aberta },
        { atividadeId: 1, tipoDfeId: 8, ...aberta },
      ],
    });
    expect(buscarAtividade("01", "2027-03-10", {}, t)?.tpDocsAdmissiveis).toEqual(["9", "100"]);
  });

  it("não conta o vínculo com o documento fora da vigência", () => {
    const t = tabelasMinimas({
      tiposDfeAtividade: [
        { atividadeId: 1, tipoDfeId: 1, inicioVigencia: "2027-01-01", fimVigencia: "2027-03-09" },
      ],
    });
    expect(buscarAtividade("01", "2027-03-10", { tpDoc: "55" }, t)).toMatchObject({
      tpDocsAdmissiveis: [],
      admissivelNoDocumento: false,
      disponivel: false,
    });
  });

  it("recusa anexo, documento e classificação inválidos com HTTP 400 e devolve undefined para o código inexistente", () => {
    const t = tabelasMinimas();
    expect(() => listarAtividades("2027-03-10", { anexos: ["X"] }, t)).toThrow(EntradaRecusada);
    expect(() => listarAtividades("2027-03-10", { tpDoc: "999" }, t)).toThrow(/desconhecido/);
    expect(() => listarAtividades("2027-03-10", { cClassTrib: "999999" }, t)).toThrow(
      /desconhecido ou fora de vigência/,
    );
    expect(buscarAtividade("99", "2027-03-10", {}, t)).toBeUndefined();
  });

  it("marca a atividade não tributável como incompatível com o cClassTrib que declara receita", () => {
    const r = buscarAtividade("90", "2027-03-10", { cClassTrib: "000001" }, tabelasMinimas());
    expect(r).toMatchObject({
      compativelComClassTrib: false,
      disponivel: false,
      sujeitaFatorR: false,
    });
  });
});

describe("consulta de classificação tributária por data", () => {
  it("devolve o efeito na receita bruta do documento e a admissibilidade", () => {
    const t = tabelasMinimas();
    expect(consultarClassificacao("000002", "2027-03-10", { tpDoc: 55 }, t)).toMatchObject({
      tpRBSN: 5,
      tipoReceitaBruta: { fatorReceita: "0.5", vocabulario: null },
      admissivelNoDocumento: true,
      naoImplementada: false,
    });
    expect(
      consultarClassificacao("000002", "2027-03-10", { tpDoc: 91, vocabulario: "NFSE" }, t),
    ).toMatchObject({
      tipoReceitaBruta: { fatorReceita: "0.0", vocabulario: "NFSE" },
      admissivelNoDocumento: false,
    });
  });

  it("não encontra o código inexistente nem o que ainda não vigora", () => {
    const t = tabelasMinimas();
    expect(consultarClassificacao("999999", "2027-03-10", {}, t)).toBeUndefined();
    expect(consultarClassificacao("000001", "2026-12-31", {}, t)).toBeUndefined();
  });
});
