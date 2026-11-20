import { describe, expect, it } from "vitest";
import { limparCnpj, mascararCnpj, pareceCnpj, problemaDoCnpj } from "./cnpj";

describe("CNPJ", () => {
  it("aplica a máscara enquanto digita", () => {
    expect(mascararCnpj("1")).toBe("1");
    expect(mascararCnpj("11222")).toBe("11.222");
    expect(mascararCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(mascararCnpj("11.222.333/0001-81 sobra")).toBe("11.222.333/0001-81");
  });

  it("aceita o formato alfanumérico em maiúsculas", () => {
    expect(mascararCnpj("12abc34501de35")).toBe("12.ABC.345/01DE-35");
    expect(limparCnpj("12.abc.345/01de-35")).toBe("12ABC34501DE35");
  });

  it("valida os dígitos verificadores, numéricos e alfanuméricos", () => {
    expect(problemaDoCnpj("11.222.333/0001-81")).toBeNull();
    expect(problemaDoCnpj("11.444.777/0001-61")).toBeNull();
    expect(problemaDoCnpj("12.ABC.345/01DE-35")).toBeNull();
    expect(problemaDoCnpj("11.222.333/0001-82")).toBe("digitoVerificador");
    expect(problemaDoCnpj("11.222.333")).toBe("incompleto");
    expect(problemaDoCnpj("11.111.111/1111-11")).toBe("repetido");
    // Letra nos dígitos verificadores não vale.
    expect(problemaDoCnpj("12.ABC.345/01DE-3A")).toBe("incompleto");
  });
});

describe("termo de busca com cara de CNPJ (nunca vai à URL)", () => {
  it("reconhece CNPJ completo ou parcial, com ou sem pontuação, numérico ou alfanumérico", () => {
    for (const t of [
      "11.222.333/0001-81",
      "11222333",
      "11.222.333/",
      "12.ABC.345/01DE-35",
      "12ABC345",
    ]) {
      expect(pareceCnpj(t)).toBe(true);
    }
  });

  it("deixa razão social e nome fantasia irem à URL", () => {
    for (const t of ["Embalagens", "embalagens exemplo", "Alfa 11", "11.222", "ltda"]) {
      expect(pareceCnpj(t)).toBe(false);
    }
  });
});
