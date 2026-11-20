import { describe, expect, it } from "vitest";
import { paraSaida } from "../oraculo/comparar.ts";
import { decimal } from "../src/decimal.ts";
import { avaliar } from "../src/expressao.ts";
import { CalculoForaDoEscopo, calcularCbsIbs, type TabelasCbsIbs } from "../src/index.ts";

const vig = { inicioVigencia: "2026-01-01", fimVigencia: null };
const tratamento = {
  id: 1,
  expressaoAliquota: "aliquota",
  expressaoAliquotaEfetiva: "aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)",
  expressaoBaseCalculo: "baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado",
  expressaoTributoCalculado: "baseCalculo*aliquotaEfetiva",
  expressaoTributoDevido: "tributoCalculado",
  expressaoPercentualDiferimento: null,
  expressaoValorDiferimento: null,
  exigeGrupoDesoneracao: false,
  possuiPercentualReducao: true,
  possuiAjuste: false,
  possuiMonofasia: false,
};

// Duas classificações: 200003 (redução de 60%) e um tratamento com ajuste, fora do escopo.
const tabelas: TabelasCbsIbs = {
  tributos: [2, 3, 4].map((id) => ({ id, ...vig })),
  situacoes: [{ id: 4, codigo: "200", inGrupoIbsCbs: true, inGrupoReducao: true, ...vig }],
  tributosSituacoes: [2, 3, 4].map((tributoId) => ({ situacaoId: 4, tributoId, ...vig })),
  classificacoes: ["200003", "200099"].map((codigo, i) => ({
    id: i + 1,
    codigo,
    situacaoId: 4,
    tipoAliquota: "Padrão",
    inGrupoMonofasiaPadrao: false,
    inGrupoMonofasiaReten: false,
    inGrupoMonofasiaRet: false,
    inGrupoMonofasiaDiferimento: false,
    ...vig,
  })),
  tratamentosClassificacoes: [
    { classificacaoId: 1, tratamentoId: 1, ...vig },
    { classificacaoId: 2, tratamentoId: 2, ...vig },
  ],
  tratamentos: [tratamento, { ...tratamento, id: 2, possuiAjuste: true }],
  percentuaisReducao: [2, 3, 4].map((tributoId) => ({
    classificacaoId: 1,
    tributoId,
    valor: "60.0",
    ...vig,
  })),
  aliquotasReferencia: [
    { tributoId: 2, valor: "0.9", ...vig },
    { tributoId: 3, valor: "0.1", ...vig },
    { tributoId: 4, valor: "0.0", ...vig },
  ],
};

describe("calcularCbsIbs", () => {
  it("aplica a alíquota nominal e a redução de 60% sobre a base", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "1000.00",
        aliquotasNominais: { cbs: "8.8", ibsEstadual: "17", ibsMunicipal: "3" },
      },
      tabelas,
    );
    expect(r && paraSaida(r)).toEqual({
      vBC: "1000.00",
      vIBS: "80.00",
      // 1000 × 8,8% × (1 − 60%)
      cbs: { aliquota: "8.80", pRedAliq: "60.00", pAliqEfet: "3.52", valor: "35.20" },
      ibsEstadual: { aliquota: "17.00", pRedAliq: "60.00", pAliqEfet: "6.80", valor: "68.00" },
      ibsMunicipal: { aliquota: "3.00", pRedAliq: "60.00", pAliqEfet: "1.20", valor: "12.00" },
    });
  });

  it("arredonda a alíquota efetiva a 4 casas e é ela que multiplica a base", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "1000000.00",
        aliquotasNominais: { cbs: "8.8123", ibsEstadual: "0", ibsMunicipal: "0" },
      },
      tabelas,
    );
    // 8,8123% × 40% = 3,52492% → publicada 3,5249%; sem a política nova daria 35249.20
    expect(r && paraSaida(r).cbs).toEqual({
      aliquota: "8.8123",
      pRedAliq: "60.00",
      pAliqEfet: "3.5249",
      valor: "35249.00",
    });
  });

  it("soma o vIBS dos valores já arredondados", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "12.00",
        aliquotasNominais: { cbs: "0", ibsEstadual: "0.5", ibsMunicipal: "0.5" },
      },
      tabelas,
    );
    // 12 × 0,5% × 40% = 0,024 → 0,02 cada; antes, o vIBS (0,048) saía 0,05
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "0.04",
      ibsEstadual: { valor: "0.02" },
      ibsMunicipal: { valor: "0.02" },
    });
  });

  it("usa a alíquota de referência das tabelas antes de 2027", () => {
    const r = calcularCbsIbs(
      { cst: "200", cClassTrib: "200003", data: "2026-06-15", baseCalculo: "1000.00" },
      tabelas,
    );
    expect(r?.cbs && paraSaida(r).cbs).toEqual({
      aliquota: "0.90",
      pRedAliq: "60.00",
      pAliqEfet: "0.36",
      valor: "3.60",
    });
  });

  it("recusa em vez de aproximar o que ainda não foi portado", () => {
    const entrada = { cst: "200", cClassTrib: "200099", data: "2026-06-15", baseCalculo: "10.00" };
    expect(() => calcularCbsIbs(entrada, tabelas)).toThrow(CalculoForaDoEscopo);
  });
});

describe("avaliar", () => {
  const v = (x: string) => decimal(x);
  it("respeita precedência e parênteses", () => {
    expect(avaliar("(1+2)*3-4/2", {}).toString()).toBe("7");
  });
  it("não arredonda soma, subtração nem multiplicação", () => {
    expect(avaliar("x*x", { x: v("0.123456789") }).toString()).toBe("0.015241578750190521");
    expect(avaliar("x-0.000000000001", { x: v("0.1") }).toString()).toBe("0.099999999999");
  });
  it("divide com 34 dígitos significativos em HALF_EVEN", () => {
    expect(avaliar("1/3", {}).toString()).toBe("0.3333333333333333333333333333333333");
    expect(avaliar("2/3", {}).toString()).toBe("0.6666666666666666666666666666666667");
  });
  it("rejeita variável desconhecida e divisão por zero", () => {
    expect(() => avaliar("a+1", {})).toThrow(/desconhecida/);
    expect(() => avaliar("1/0", {})).toThrow(/zero/);
  });
});
