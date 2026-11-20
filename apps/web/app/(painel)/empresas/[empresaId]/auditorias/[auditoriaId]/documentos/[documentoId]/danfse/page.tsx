import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../../../componentes/painel/controles-prototipo";
import { TelaDanfse } from "../../../../../../../../../componentes/telas/danfse";
import { obterAuditoria, obterDocumento } from "../../../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("DANFSe");

const estados = ["completo", "carregando", "erro"];

export default async function Danfse({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; auditoriaId: string; documentoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, auditoriaId, documentoId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const [dados, documento] = await Promise.all([
    obterAuditoria(empresaId, auditoriaId),
    obterDocumento(empresaId, auditoriaId, documentoId),
  ]);
  // DANFSe é só da NFS-e e precisa de um XML lido (história 78).
  if (!dados || !documento || documento.tipo !== "nfse" || documento.situacao === "falhou")
    notFound();
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/auditorias/${auditoriaId}/documentos/${documentoId}/danfse`}
        params={query}
        estados={estados}
      />
      <TelaDanfse
        empresa={empresa}
        auditoria={dados.auditoria}
        documento={documento}
        estado={simulado(query, estados)}
      />
    </>
  );
}
