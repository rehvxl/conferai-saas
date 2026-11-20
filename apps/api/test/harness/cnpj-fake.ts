import type { DadosPublicosDoCnpj } from "@conferai/contratos";
import { problemaDoCnpj } from "@conferai/contratos";
import { FonteDeCnpjIndisponivel } from "../../src/empresas-atendidas/erros.ts";
import type { PortaCnpj } from "../../src/empresas-atendidas/index.ts";

// CNPJ válido (dígitos verificadores certos) a partir de um número: o teste escolhe quantos precisar.
export const gerarCnpj = (n: number) => {
  const base = `1${String(n).padStart(11, "0")}`;
  for (let d = 0; d < 100; d++) {
    const c = `${base}${String(d).padStart(2, "0")}`;
    if (problemaDoCnpj(c) === null) return c;
  }
  throw new Error("sem CNPJ válido para a base");
};

export const dadosPublicos = (extra: Partial<DadosPublicosDoCnpj> = {}): DadosPublicosDoCnpj => ({
  razaoSocial: "Comércio de Embalagens Exemplo Ltda",
  nomeFantasia: "Embalagens Exemplo",
  cnae: "1721-4/00",
  municipio: "Campinas",
  uf: "SP",
  regime: null,
  situacaoCadastral: "ativa",
  ...extra,
});

// Fonte pública de CNPJ controlada pelo teste: CNPJ não registrado devolve uma empresa ativa qualquer;
// `registrar(cnpj, null)` é "não encontrado" e `indisponivel` simula a fonte fora do ar.
export const criarCnpjFake = () => {
  const registrados = new Map<string, DadosPublicosDoCnpj | null>();
  const estado = { indisponivel: false };
  const porta: PortaCnpj = {
    async consultar(cnpj) {
      if (estado.indisponivel) throw new FonteDeCnpjIndisponivel();
      return registrados.has(cnpj) ? (registrados.get(cnpj) ?? null) : dadosPublicos();
    },
  };
  return {
    porta,
    registrar: (cnpj: string, dados: DadosPublicosDoCnpj | null) => registrados.set(cnpj, dados),
    indisponivel: (valor: boolean) => {
      estado.indisponivel = valor;
    },
  };
};
