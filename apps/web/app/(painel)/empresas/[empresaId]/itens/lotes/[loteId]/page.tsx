import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { TelaLote } from "../../../../../../../componentes/telas/lote";
import { CabecalhoPagina } from "../../../../../../../componentes/ui/cabecalho-pagina";
import { obterUso } from "../../../../../../../dominio/fonte";
import { obterLote } from "../../../../../../../dominio/fonte-onda4";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Lote de Classificação");

const estados = ["completo", "carregando", "erro"];

export default async function Lote({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; loteId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, loteId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  // Lote de outra Conta ou inexistente responde "não encontrado" (isolamento entre Contas).
  const lote = await obterLote(empresaId, loteId);
  if (!lote) notFound();
  const uso = await obterUso("pro-ativo");
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/itens/lotes/${loteId}`}
        params={query}
        estados={estados}
      />
      <CabecalhoPagina
        titulo="Lote de Classificação"
        descricao={`Planilha ${lote.arquivo}, para ${empresa.nomeCurto}.`}
      />
      <TelaLote
        empresa={empresa}
        lote={lote}
        estado={simulado(query, estados)}
        renovaEm={uso.renovaEm}
      />
    </>
  );
}
