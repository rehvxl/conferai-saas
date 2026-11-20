import { criarGoogleSimulado } from "../../../src/contas/google-simulado.ts";
import type { CriarFake } from "../fake.ts";

const fake: CriarFake = ({ simulado = false }) => {
  if (!simulado) return { expor: undefined };
  const google = criarGoogleSimulado();
  const desfazer = google.instalar();
  return {
    dependencias: { provedoresSimulados: { google } },
    expor: undefined,
    encerrar: desfazer,
  };
};
export default fake;
