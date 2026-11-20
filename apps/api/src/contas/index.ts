export type { ConfigContas, DependenciasAuth } from "./auth.ts";
export {
  CREDENCIAIS_SIMULADAS,
  criarGoogleSimulado,
  type GoogleSimulado,
} from "./google-simulado.ts";
export { exigirOrigemConfiavel } from "./origem.ts";
export { registrarContas } from "./rotas.ts";
export {
  type Contas,
  criarContas,
  exigirAdministrador,
  exigirConta,
  exigirSessao,
} from "./sessao.ts";
