import { criarGoogleSimulado } from "../../src/contas/google-simulado.ts";

export type { PerfilGoogle } from "../../src/contas/google-simulado.ts";

// O Google dos testes é o mesmo do modo `PROVEDORES_SIMULADOS`: só a instalação muda.
export const criarGoogleFake = () => {
  const simulado = criarGoogleSimulado();
  return { autorizar: simulado.autorizar, restaurar: simulado.instalar() };
};
