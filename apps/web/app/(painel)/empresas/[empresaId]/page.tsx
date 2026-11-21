import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { VisaoGeral } from "../../../../componentes/telas/empresa-visao-geral";
import { apiIntegrada } from "../../../../dominio/api";
import { listarSimulacoes, listarVersoes, obterEmpresa } from "../../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../../dominio/simulacao-contexto";
import { simulado } from "../../../../prototipo/simulado";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ empresaId: string }>;
}): Promise<Metadata> => {
  const e = await obterEmpresa((await params).empresaId);
  return { title: `Visão geral, ${e?.nomeCurto ?? ""}` };
};

export default async function VisaoGeralDaEmpresa({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const empresa = await obterEmpresa(empresaId);
  if (!empresa) notFound();
  const [versoes, lista, contexto] = await Promise.all([
    listarVersoes(),
    listarSimulacoes(empresaId, {}),
    // Com a API, "desatualizada" é em relação à Versão vigente real, não à ilustrativa.
    apiIntegrada() ? contextoDaSimulacao() : undefined,
  ]);
  const vigente =
    contexto?.versaoVigente ??
    versoes.find((v) => v.vigente) ??
    (versoes[0] as (typeof versoes)[number]);
  const desatualizadas = lista.linhas.filter((s) => s.versao.id !== vigente.id).length;
  return (
    <>
      {!apiIntegrada() && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}`}
          params={query}
          estados={["completo", "carregando", "vazio", "erro", "desatualizadas"]}
        />
      )}
      <VisaoGeral
        empresa={empresa}
        versaoVigente={vigente}
        simulacoes={lista.linhas.slice(0, 5)}
        desatualizadas={desatualizadas}
        estado={simulado(query)}
      />
    </>
  );
}
