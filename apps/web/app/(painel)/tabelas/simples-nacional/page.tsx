import type { Metadata } from "next";
import { ConsultaSimplesNacional } from "../../../../componentes/telas/simples-nacional";
import { RegiaoDeErro } from "../../../../componentes/telas/tabelas-comum";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import {
  ANEXOS,
  consultarAtividades,
  consultarClassificacao,
  simular,
} from "../../../../dominio/simples";
import {
  dataDaUrl,
  estadoDaSincronizacao,
  hoje,
  listarVersoes,
  tentar,
  versaoDaUrl,
} from "../../../../dominio/tabelas";
import { um } from "../../../../prototipo/params";

export const metadata: Metadata = { title: "Simples Nacional, Tabelas" };

const base = "/tabelas/simples-nacional";

export default async function SimplesNacional({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const em = dataDaUrl(um(query.em));
  const anexo = ANEXOS.find((a) => a === um(query.anexo));
  const cabecalho = (
    <CabecalhoPagina
      titulo="Simples Nacional"
      descricao="Atividades e Classificação aplicáveis a empresas do Simples Nacional, por data."
    />
  );
  const dados = await tentar(async () => {
    const [versoes, sincronizacao] = await Promise.all([listarVersoes(), estadoDaSincronizacao()]);
    const pedido = { versaoId: versaoDaUrl(um(query.versao)), em };
    const consulta = await consultarAtividades({ ...pedido, q: um(query.q), anexo });
    // A Classificação e a Simulação usam a mesma Versão e a mesma data da consulta de Atividades.
    const fixa = { versaoId: consulta.versao.id, data: consulta.data };
    const codigo = um(query.classificacao)?.trim();
    const classificacao = codigo
      ? { codigo, consultada: await consultarClassificacao(codigo, fixa) }
      : undefined;
    // A Simulação só roda quando a pessoa a pede (a URL traz a Atividade) e a Atividade existe na lista.
    const atividadeDaSimulacao = consulta.atividades.find((a) => a.codigo === um(query.atividade));
    const simulacao =
      atividadeDaSimulacao && um(query.pcbs) && um(query.pibs)
        ? await (async () => {
            const entrada = {
              atividade: atividadeDaSimulacao,
              classificacao: um(query.cclasstrib) ?? "",
              base: um(query.valor) ?? "",
              pCbs: um(query.pcbs) ?? "",
              pIbs: um(query.pibs) ?? "",
            };
            return {
              entrada,
              data: consulta.data,
              resultado: await simular(entrada, {
                versaoId: consulta.versao.id,
                data: consulta.data,
              }),
            };
          })()
        : undefined;
    return { versoes, sincronizacao, consulta, classificacao, simulacao };
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {cabecalho}
      {!dados.ok ? (
        <RegiaoDeErro titulo="Não foi possível carregar o Simples Nacional" href={base} />
      ) : (
        <ConsultaSimplesNacional
          atividades={dados.valor.consulta.atividades}
          versao={dados.valor.consulta.versao}
          data={dados.valor.consulta.data}
          aviso={dados.valor.consulta.aviso}
          params={query}
          sincronizacao={dados.valor.sincronizacao}
          classificacao={dados.valor.classificacao}
          simulacao={dados.valor.simulacao}
          foraDoIntervalo={dados.valor.consulta.foraDoIntervalo}
          intervalo={{ de: dados.valor.versoes.at(-1)?.dataIso ?? "", ate: hoje() }}
        />
      )}
    </div>
  );
}
