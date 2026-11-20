import { describe, expect, it } from "vitest";
import { problemaDoCnpj } from "../componentes/ui/cnpj";
import { cnpjsDeExemplo, empresas } from "./fixtures";

describe("dados ilustrativos", () => {
  it("todo CNPJ de exemplo tem dígito verificador válido, para a tela de CNPJ se comportar como a real", () => {
    for (const c of [...empresas.map((e) => e.cnpj), ...Object.values(cnpjsDeExemplo)]) {
      expect(problemaDoCnpj(c), c).toBeNull();
    }
  });

  it("os ids de Empresa atendida são opacos: nunca o CNPJ", () => {
    for (const e of empresas) expect(e.id).toMatch(/^e_[a-z0-9]{6}$/);
  });
});
