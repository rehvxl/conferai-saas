import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { DetalheDoCodigo } from "../../../../../componentes/telas/tabela-codigo";
import { obterCodigo } from "../../../../../dominio/fonte";
import { um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";
import { tabelaValida, versaoConsultada } from "../../../../../prototipo/tabelas";

export const metadata: Metadata = { title: "Código das tabelas" };

export default async function Codigo({
  params,
  searchParams,
}: {
  params: Promise<{ tabela: string; codigo: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const p = await params;
  const tabela = tabelaValida(p.tabela);
  const query = await searchParams;
  const codigo = await obterCodigo(tabela, decodeURIComponent(p.codigo));
  if (!codigo) notFound();
  const { versao } = await versaoConsultada(um(query.versao));
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base={`/tabelas/${tabela}/${p.codigo}`}
        params={query}
        estados={["completo", "carregando", "erro", "desatualizadas"]}
      />
      <DetalheDoCodigo codigo={codigo} versao={versao} estado={simulado(query)} />
    </div>
  );
}
