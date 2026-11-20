import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { ExportarAuditoria } from "../../../../../../../componentes/telas/auditoria-exportar";
import { obterAuditoria, obterConta } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { um } from "../../../../../../../prototipo/params";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Exportar Auditoria");

const estados = ["completo", "carregando", "erro", "desatualizadas"];

export default async function Exportar({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; auditoriaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, auditoriaId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const [dados, conta] = await Promise.all([obterAuditoria(empresaId, auditoriaId), obterConta()]);
  // Auditoria em processamento não exporta: o resultado ainda é parcial.
  if (!dados || dados.auditoria.situacao === "em-processamento") notFound();
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/auditorias/${auditoriaId}/exportar`}
        params={query}
        estados={estados}
      />
      <ExportarAuditoria
        empresa={empresa}
        auditoria={dados.auditoria}
        resumo={dados.resumo}
        documentos={dados.documentos}
        conta={conta}
        formato={um(query.formato) === "planilha" ? "planilha" : "pdf"}
        estado={simulado(query, estados)}
      />
    </>
  );
}
