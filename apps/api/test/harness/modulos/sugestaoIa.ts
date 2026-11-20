import { criarModeloSimulado } from "../../../src/sugestao-ia/simulado.ts";
import type { CriarFake } from "../fake.ts";

const fake: CriarFake = () => ({
  portas: { modeloIA: criarModeloSimulado() },
  expor: undefined,
});
export default fake;
