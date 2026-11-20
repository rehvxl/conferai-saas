import { describe, expect, it } from "vitest";
import { paraSaida } from "../oraculo/comparar.ts";
import { calcularImpostoSeletivo, calcularTributos, type TabelasCbsIbs } from "../src/index.ts";

const vig = { inicioVigencia: "2026-01-01", fimVigencia: null };
const cbs = {
  id: 1,
  expressaoAliquota: "aliquota",
  expressaoAliquotaEfetiva: "aliquota",
  expressaoBaseCalculo: "baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado",
  expressaoTributoCalculado: "baseCalculo*aliquotaEfetiva",
  expressaoTributoDevido: "tributoCalculado",
  expressaoPercentualDiferimento: null,
  expressaoValorDiferimento: null,
  exigeGrupoDesoneracao: false,
  incompativelComSuspensao: false,
  possuiPercentualReducao: false,
  possuiAjuste: false,
  possuiMonofasia: false,
};
const formula = "baseCalculo*aliquotaAdValorem+quantidade*aliquotaAdRem";
const tabelas: TabelasCbsIbs = {
  tributos: [1, 2, 3, 4].map((id) => ({ id, ...vig })),
  situacoes: [
    { id: 1, codigo: "000", inGrupoIbsCbs: true, inGrupoReducao: false, ...vig },
    { id: 2, codigo: "000", inGrupoIbsCbs: false, inGrupoReducao: false, ...vig },
    { id: 3, codigo: "200", inGrupoIbsCbs: false, inGrupoReducao: false, ...vig },
  ],
  tributosSituacoes: [
    ...[2, 3, 4].map((tributoId) => ({ situacaoId: 1, tributoId, ...vig })),
    { situacaoId: 2, tributoId: 1, ...vig },
    { situacaoId: 3, tributoId: 1, ...vig },
  ],
  classificacoes: [
    { id: 10, codigo: "000001", situacaoId: 1, tipoAliquota: "Padrão" },
    {
      id: 20,
      codigo: "000001",
      situacaoId: 2,
      tipoAliquota: "Alíquotas Combinadas (Ad Valorem e Ad Rem)",
    },
    {
      id: 21,
      codigo: "200001",
      situacaoId: 3,
      tipoAliquota: "Alíquotas Combinadas (Ad Valorem e Ad Rem)",
    },
  ].map((c) => ({
    ...c,
    inGrupoMonofasiaPadrao: false,
    inGrupoMonofasiaReten: false,
    inGrupoMonofasiaRet: false,
    inGrupoMonofasiaDiferimento: false,
    ...vig,
  })),
  tratamentosClassificacoes: [
    { classificacaoId: 10, tratamentoId: 1, ...vig },
    { classificacaoId: 20, tratamentoId: 2, ...vig },
    { classificacaoId: 21, tratamentoId: 3, ...vig },
  ],
  tratamentos: [
    cbs,
    {
      ...cbs,
      id: 2,
      expressaoAliquota: null,
      expressaoAliquotaEfetiva: null,
      expressaoTributoCalculado: formula,
      expressaoBaseCalculo: "baseCalculoInformada",
    },
    {
      ...cbs,
      id: 3,
      expressaoAliquota: null,
      expressaoAliquotaEfetiva: null,
      expressaoTributoCalculado: "0",
      expressaoBaseCalculo: "baseCalculoInformada",
    },
  ],
  percentuaisReducao: [],
  aliquotasReferencia: [
    { tributoId: 2, valor: "0.9", ...vig },
    { tributoId: 3, valor: "0.1", ...vig },
    { tributoId: 4, valor: "0.0", ...vig },
  ],
  aliquotasAdValorem: [],
  redutoresCompraGov: [{ valor: "0", ...vig }],
  transferenciasCbs: [{ valor: "0", ...vig }],
  aliquotasAdValoremProduto: [
    { id: 1, ncm: "2203", tributoId: 1, valor: "10", ...vig },
    { id: 2, ncm: "22030001", tributoId: 1, valor: "20", ...vig },
    { id: 3, ncm: "22030002", tributoId: 1, valor: "30", ...vig },
    { id: 4, ncm: "2402", tributoId: 1, valor: "9", ...vig },
    { id: 5, ncm: "24021000", tributoId: 1, valor: "5", ...vig },
    { id: 6, ncm: "24022000", tributoId: 1, valor: null, ...vig },
  ],
  excecoesAdValoremProduto: [{ ncm: "22030002", produtoId: 3, ...vig }],
  aliquotasAdRemProduto: [
    { id: 1, ncm: "22030001", tributoId: 1, valor: "0.5", unidade: "LT", ...vig },
    { id: 2, ncm: "24021000", tributoId: 1, valor: null, unidade: "VN", ...vig },
  ],
  excecoesAdRemProduto: [],
  ncms: ["22030001", "22030002", "22039999", "24021000", "24022000"],
};

const nominaisCbs = { cbs: "8.8", ibsEstadual: "10", ibsMunicipal: "5" };

describe("Imposto Seletivo", () => {
  it("soma ad valorem e ad rem numa conta só e publica o vIS a 2 casas", () => {
    const r = calcularTributos(
      {
        ncm: "24021000",
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "110.00",
        aliquotasNominais: {
          ...nominaisCbs,
          impostoSeletivo: { adValorem: "1.25", adRem: "0.125" },
        },
        impostoSeletivo: {
          cst: "000",
          cClassTrib: "000001",
          baseCalculo: "100.00",
          quantidade: "3.5",
          unidade: "VN",
          impostoInformado: "10.00",
        },
      },
      tabelas,
    );
    // 100 × 1,25% + 3,5 × 0,125 = 1,6875 → 1,69; base de CBS = 110 − 10 + 1,69
    expect(r && paraSaida(r).impostoSeletivo).toEqual({
      cst: "000",
      cClassTrib: "000001",
      vBC: "100.00",
      pIS: "1.25",
      pISEspec: "0.125",
      adRem: "0.125",
      uTrib: "VN",
      qTrib: "3.5000",
      vIS: "1.69",
    });
    expect(r && paraSaida(r)).toMatchObject({ vBC: "101.69", cbs: { valor: "8.95" } });
  });

  it("arredonda 0,125 para o par (0,12) e omite ad rem, quantidade e unidade ausentes", () => {
    const r = calcularTributos(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "10.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: { adValorem: "1.25" } },
        impostoSeletivo: { cst: "000", cClassTrib: "000001", baseCalculo: "10.00" },
      },
      tabelas,
    );
    expect(r && paraSaida(r).impostoSeletivo).toMatchObject({
      pIS: "1.25",
      adRem: null,
      pISEspec: null,
      qTrib: null,
      uTrib: null,
      vIS: "0.12",
    });
    expect(r && paraSaida(r).vBC).toBe("10.12");
  });

  it("ad rem de 0,005 sozinha arredonda o valor a zero e não publica pIS", () => {
    const r = calcularTributos(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "100.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: { adRem: "0.005" } },
        impostoSeletivo: {
          cst: "000",
          cClassTrib: "000001",
          baseCalculo: "100.00",
          quantidade: "1",
          unidade: "UN",
        },
      },
      tabelas,
    );
    expect(r && paraSaida(r).impostoSeletivo).toMatchObject({
      pIS: null,
      adRem: "0.005",
      qTrib: "1",
      vIS: "0.00",
    });
    expect(r && paraSaida(r).vBC).toBe("100.00");
  });

  it("publica a alíquota ad valorem a 4 casas antes de multiplicar", () => {
    const r = calcularImpostoSeletivo(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "1000.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: { adValorem: "1.23455" } },
        impostoSeletivo: { cst: "000", cClassTrib: "000001", baseCalculo: "1000.00" },
      },
      tabelas,
    );
    // 1,23455 → 1,2346; 1000 × 1,2346% = 12,346 → 12,35. Sem o arredondamento: 12,3455 → 12,35 também
    // no HALF_EVEN de 2 casas, então o que a saída discrimina é o pIS.
    expect(r?.aliquotaAdValorem?.toString()).toBe("1.2346");
  });

  it("tratamento sem cálculo devolve vIS zero e não altera a base de CBS", () => {
    const r = calcularTributos(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "100.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: { adValorem: "10", adRem: "1" } },
        impostoSeletivo: {
          cst: "200",
          cClassTrib: "200001",
          baseCalculo: "100.00",
          quantidade: "2",
          unidade: "UN",
        },
      },
      tabelas,
    );
    expect(r && paraSaida(r)).toMatchObject({
      vBC: "100.00",
      impostoSeletivo: { cClassTrib: "200001", pIS: "10.00", adRem: "1.00", vIS: "0.00" },
    });
  });

  it("soma o vIS quando a base de CBS é maior que a do IS e o informado está ausente", () => {
    const r = calcularTributos(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "80.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: { adValorem: "0", adRem: "1" } },
        impostoSeletivo: {
          cst: "000",
          cClassTrib: "000001",
          baseCalculo: "50.00",
          quantidade: "2",
          unidade: "UN",
        },
      },
      tabelas,
    );
    // vIS = 2,00; base = 80 − 0 + 2. pIS zero é publicado; não é o mesmo que ad valorem ausente.
    expect(r && paraSaida(r)).toMatchObject({
      vBC: "82.00",
      impostoSeletivo: { pIS: "0.00", adRem: "1.00", vIS: "2.00" },
    });
  });

  it("não calcula o grupo quando nenhuma alíquota se resolve", () => {
    const r = calcularTributos(
      {
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "100.00",
        aliquotasNominais: nominaisCbs,
        impostoSeletivo: { cst: "000", cClassTrib: "000001", baseCalculo: "100.00" },
        ncm: "22039999",
      },
      {
        ...tabelas,
        aliquotasAdValoremProduto: tabelas.aliquotasAdValoremProduto.filter(
          (a) => a.ncm !== "2203",
        ),
      },
    );
    expect(r && paraSaida(r).impostoSeletivo).toBeNull();
    expect(r && paraSaida(r).vBC).toBe("100.00");
  });
});

describe("busca da alíquota por NCM", () => {
  const entrada = (ncm: string, is?: { adValorem?: string; adRem?: string }) =>
    calcularImpostoSeletivo(
      {
        ncm,
        cst: "000",
        cClassTrib: "000001",
        data: "2027-03-10",
        baseCalculo: "100.00",
        aliquotasNominais: { ...nominaisCbs, impostoSeletivo: is },
        impostoSeletivo: {
          cst: "000",
          cClassTrib: "000001",
          baseCalculo: "100.00",
          quantidade: "1",
          unidade: "UN",
        },
      },
      tabelas,
    );

  it("fica com o prefixo mais longo", () => {
    expect(entrada("22030001")?.aliquotaAdValorem?.toString()).toBe("20");
    expect(entrada("22030001")?.aliquotaAdRem?.toString()).toBe("0.5");
  });

  it("a exceção tira a linha e vale o prefixo mais curto", () => {
    expect(entrada("22030002")?.aliquotaAdValorem?.toString()).toBe("10");
    expect(entrada("22030002")?.aliquotaAdRem).toBeNull();
  });

  it("valor nulo na linha mais longa não cai para o prefixo que tem valor", () => {
    // 24022000 casa com 2402 (9%) e com a linha de 8 dígitos sem valor: vale a sem valor, e não há IS.
    expect(entrada("24021000")?.aliquotaAdValorem?.toString()).toBe("5");
    expect(entrada("24022000")).toBeNull();
  });

  it("a nominal informada vale mais que a tabela", () => {
    const r = entrada("22030001", { adValorem: "7" });
    expect(r?.aliquotaAdValorem?.toString()).toBe("7");
    expect(r?.aliquotaAdRem?.toString()).toBe("0.5");
  });

  it("ignora NCM que não existe na tabela", () => {
    expect(entrada("99999999")).toBeNull();
  });
});
