import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { ImpactoDaVersao } from "../../../../../../componentes/telas/tabela-versoes";
import { CabecalhoPagina } from "../../../../../../componentes/ui/cabecalho-pagina";
import { obterImpacto, obterVersao } from "../../../../../../dominio/fonte";
import { um } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Impacto de uma Versão das tabelas" };

export default async function Impacto({
  params,
  searchParams,
}: {
  params: Promise<{ versaoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { versaoId } = await params;
  const query = await searchParams;
  const versao = await obterVersao(versaoId);
  if (!versao) notFound();
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base={`/tabelas/versoes/${versaoId}/impacto`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "desatualizadas"]}
      />
      <CabecalhoPagina
        titulo={`Impacto da Versão ${versao.id}`}
        descricao="Itens confirmados que a Versão afeta, por Empresa atendida."
      />
      <ImpactoDaVersao
        versao={versao}
        impacto={await obterImpacto(versao.id)}
        estado={simulado(query)}
        empresaFiltrada={um(query.empresa)}
      />
    </div>
  );
}
