// O que as telas de Simulação precisam saber além da própria Simulação: a Versão vigente, o estado da
// sincronização das tabelas (7.7), o uso do Plano (7.4) e a data de hoje. Com `API_URL` vem da API; sem ela,
// dos protótipos (o estado vem de `?simular=`).
import { apiIntegrada, ErroDaApi } from "./api";
import { HOJE, versaoVigente } from "./fixtures";
import { obterUsoDeSimulacoes } from "./fonte-simulacao";
import {
  estadoDaSincronizacao,
  hoje,
  listarVersoes,
  type Sincronizacao,
  versaoVigenteDe,
} from "./tabelas";
import type { VersaoTabelas } from "./tipos";

export const contextoDaSimulacao = async (): Promise<{
  versaoVigente: VersaoTabelas;
  hoje: string;
  sincronizacao?: Sincronizacao;
  uso?: Awaited<ReturnType<typeof obterUsoDeSimulacoes>>;
}> => {
  if (!apiIntegrada()) return { versaoVigente, hoje: HOJE };
  const [versoes, sincronizacao, uso] = await Promise.all([
    listarVersoes(),
    estadoDaSincronizacao(),
    obterUsoDeSimulacoes(),
  ]);
  const vigente = versaoVigenteDe(versoes);
  if (!vigente) throw new ErroDaApi(404, "versao_vigente_inexistente");
  return { versaoVigente: vigente, hoje: hoje(), sincronizacao, uso };
};
