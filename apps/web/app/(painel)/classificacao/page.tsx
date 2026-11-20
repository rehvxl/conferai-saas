import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { ClassificacaoAvulsa } from "../../../componentes/telas/classificacao-avulsa";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada, ErroDaApi } from "../../../dominio/api";
import { listarEmpresasRecentes, listarVersoes } from "../../../dominio/fonte";
import { obterUsoDeClassificacoes } from "../../../dominio/fonte-api";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Classificação avulsa" };

const estados = [
  "completo",
  "carregando",
  "erro",
  "limite",
  { valor: "gasto-ia", rotulo: "Limite de gasto de IA" },
  "desatualizadas",
];

const semUso = (erro: unknown) => {
  if (erro instanceof ErroDaApi && erro.status === 0) return undefined;
  throw erro;
};

export default async function Avulsa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const integrada = apiIntegrada();
  const [empresas, versoes, uso] = await Promise.all([
    listarEmpresasRecentes(),
    listarVersoes(),
    // Com a API o uso do mês é o real; se ela cair, a consulta responde com o erro dela.
    integrada ? obterUsoDeClassificacoes().catch(semUso) : undefined,
  ]);
  const vigente = versoes.find((v) => v.vigente) ?? (versoes[0] as (typeof versoes)[number]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!integrada && <ControlesPrototipo base="/classificacao" params={query} estados={estados} />}
      <CabecalhoPagina
        titulo="Classificação avulsa"
        descricao="Experimente uma Classificação sem cadastrar Item. Depois, salve como Item de uma Empresa atendida."
      />
      <ClassificacaoAvulsa
        empresas={empresas}
        versaoVigente={vigente}
        integrado={integrada}
        uso={uso}
        estado={
          integrada
            ? uso?.atingido
              ? "limite"
              : "completo"
            : simulado(
                query,
                estados.map((e) => (typeof e === "string" ? e : e.valor)),
              )
        }
      />
    </div>
  );
}
