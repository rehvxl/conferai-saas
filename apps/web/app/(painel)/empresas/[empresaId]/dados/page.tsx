import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { DadosDaEmpresa } from "../../../../../componentes/telas/empresa-dados";
import { apiIntegrada } from "../../../../../dominio/api";
import { obterEmpresa } from "../../../../../dominio/fonte";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ empresaId: string }>;
}): Promise<Metadata> => {
  const e = await obterEmpresa((await params).empresaId);
  return { title: `Dados, ${e?.nomeCurto ?? ""}` };
};

export default async function Dados({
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
  return (
    <>
      {!apiIntegrada() && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/dados`}
          params={query}
          estados={["completo", "carregando", "erro"]}
        />
      )}
      <DadosDaEmpresa empresa={empresa} estado={apiIntegrada() ? "completo" : simulado(query)} />
    </>
  );
}
