import { describe, expect, it } from "vitest";
import { obterProjecaoDaEmpresa, obterSimulacao, obterTransicaoDaSimulacao } from "./fonte";
import { dividirHalfEven } from "./ilustrativo/cronograma";
import {
  anoDe,
  baseAnualDoItem,
  calcularTransicao,
  entradaDaSimulacao,
  somaDeTextos,
  variacao,
} from "./projecao";

const umaLinha = { base: "10000.00" };

describe("calcularTransicao", () => {
  it("cobre 2026 a 2033, do teste ao regime pleno", () => {
    const t = calcularTransicao({ linhas: [umaLinha], ufDestino: "SP" });
    expect(t.anos.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(anoDe(t, 2026).fase).toBe("teste");
    expect(anoDe(t, 2033).fase).toBe("pleno");
  });

  it("2033 cobra as alíquotas de referência, sem tributos atuais", () => {
    const t = calcularTransicao({
      linhas: [umaLinha],
      ufDestino: "SP",
      cargaAtual: { federal: "9.25", subnacional: "17.00" },
    });
    const a = anoDe(t, 2033);
    expect(a.cbs).toBe("900.00");
    expect(a.ibs).toBe("1770.00");
    expect(a.federais).toBe("0.00");
    expect(a.subnacionais).toBe("0.00");
  });

  it("2026 cobra só a alíquota de teste e mantém os tributos atuais", () => {
    const t = calcularTransicao({
      linhas: [umaLinha],
      ufDestino: "SP",
      cargaAtual: { federal: "9.25", subnacional: "17.00" },
    });
    const a = anoDe(t, 2026);
    expect(a.cbs).toBe("90.00");
    expect(a.ibs).toBe("10.00");
    expect(a.federais).toBe("925.00");
    expect(a.subnacionais).toBe("1700.00");
    expect(t.antes).toBe("2625.00");
  });

  it("o total do ano é a soma das partes, e o antes só existe com carga atual", () => {
    const t = calcularTransicao({
      linhas: [umaLinha],
      ufDestino: "MG",
      cargaAtual: { federal: "9.25", subnacional: "17.00" },
    });
    for (const a of t.anos)
      expect(a.total).toBe(somaDeTextos(a.cbs, a.ibs, a.federais, a.subnacionais));
    expect(calcularTransicao({ linhas: [umaLinha], ufDestino: "MG" }).antes).toBeUndefined();
  });

  it("a redução de 60% corta CBS e IBS e não mexe na carga atual", () => {
    const t = calcularTransicao({
      linhas: [{ ...umaLinha, reducao: "60.00" }],
      ufDestino: "SP",
      cargaAtual: { federal: "9.25", subnacional: "17.00" },
    });
    expect(anoDe(t, 2033).cbs).toBe("360.00");
    expect(anoDe(t, 2033).ibs).toBe("708.00");
    expect(anoDe(t, 2026).federais).toBe("925.00");
  });

  it("a UF de destino muda o IBS pleno", () => {
    const mg = calcularTransicao({ linhas: [umaLinha], ufDestino: "MG" });
    const pe = calcularTransicao({ linhas: [umaLinha], ufDestino: "PE" });
    expect(anoDe(mg, 2033).ibs).toBe("1790.00");
    expect(anoDe(pe, 2033).ibs).toBe("1730.00");
  });

  it("soma linhas já arredondadas", () => {
    const t = calcularTransicao({
      linhas: [{ base: "0.05" }, { base: "0.05" }, { base: "0.05" }],
      ufDestino: "SP",
    });
    // 0,05 x 9% = 0,0045 -> 0,00 em cada linha (HALF_EVEN): o total é a soma dos valores publicados.
    expect(anoDe(t, 2033).cbs).toBe("0.00");
  });
});

describe("apoio", () => {
  it("HALF_EVEN", () => {
    expect(dividirHalfEven(25n, 10n)).toBe(2n);
    expect(dividirHalfEven(35n, 10n)).toBe(4n);
    expect(dividirHalfEven(26n, 10n)).toBe(3n);
  });
  it("base anual em centavos exatos", () => {
    expect(baseAnualDoItem({ valorUnitario: "12.50", quantidadeMensal: 100 })).toBe("15000.00");
    expect(baseAnualDoItem({ valorUnitario: "12,5", quantidadeMensal: -3 })).toBe("0.00");
  });
  it("variação com sentido e percentual", () => {
    expect(variacao("90.00", "100.00")).toEqual({
      valor: "10.00",
      sentido: -1,
      percentual: "10.0",
    });
    expect(variacao("1.00", "0.00").percentual).toBeNull();
  });
});

describe("dados ilustrativos da transição", () => {
  it("2033 da Simulação 0005 reproduz CBS e IBS do resultado da onda 1", async () => {
    const s = await obterSimulacao("e_7k2m9q", "s_0005");
    if (!s) throw new Error("Simulação 0005 ausente");
    const a = anoDe(await obterTransicaoDaSimulacao(s), 2033);
    expect(a.cbs).toBe(s.totais.cbs);
    expect(a.ibs).toBe(s.totais.ibs);
  });

  it("2033 da Simulação 0003, de Versão anterior, usa o IBS da Versão dela", async () => {
    const s = await obterSimulacao("e_7k2m9q", "s_0003");
    if (!s) throw new Error("Simulação 0003 ausente");
    expect(anoDe(await obterTransicaoDaSimulacao(s), 2033).ibs).toBe(s.totais.ibs);
    expect(entradaDaSimulacao(s, undefined).ibsReferencia).toBe("18.00");
  });

  it("a Simulação sem carga atual informada não tem o antes", async () => {
    const s = await obterSimulacao("e_7k2m9q", "s_0001");
    if (!s) throw new Error("Simulação 0001 ausente");
    expect((await obterTransicaoDaSimulacao(s)).antes).toBeUndefined();
  });

  it("a projeção deixa de fora Itens sem Classificação e sem volume", async () => {
    const p = await obterProjecaoDaEmpresa("e_7k2m9q");
    expect(p.fora.semClassificacao).toBe(8);
    expect(p.fora.semVolume).toBeGreaterThan(0);
    expect(p.linhas.length + p.fora.semVolume + p.fora.semClassificacao).toBe(60);
    expect((await obterProjecaoDaEmpresa("e_1y9z3k")).linhas).toHaveLength(0);
  });
});
