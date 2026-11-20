import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { RelatorioDeAuditoria } from "../../../../../../componentes/telas/auditoria";
import { gravidades } from "../../../../../../dominio/auditoria";
import {
  listarDivergencias,
  listarDocumentos,
  obterAuditoria,
  obterDocumento,
} from "../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { inteiro, um } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Auditoria");

export default async function Auditoria({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; auditoriaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, auditoriaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const dados = await obterAuditoria(empresaId, auditoriaId);
  if (!dados) notFound();
  const { auditoria, documentos, resumo, itensDesconhecidos } = dados;

  const gravidade = gravidades.find((g) => g === um(query.gravidade));
  const tipo = (["estrutura", "classificacao", "valores"] as const).find(
    (t) => t === um(query.tipo),
  );
  const situacao = (["conforme", "divergente", "nao-conferido", "falhou"] as const).find(
    (s) => s === um(query.situacao),
  );
  const filtro = {
    gravidade,
    tipo,
    situacao,
    ordem: um(query.ordem),
    pagina: inteiro(query.pagina),
  };
  const [lista, divergencias, aberto] = await Promise.all([
    listarDocumentos(documentos, filtro),
    listarDivergencias(documentos, filtro),
    um(query.documento)
      ? obterDocumento(empresaId, auditoriaId, um(query.documento) as string)
      : null,
  ]);
  const estados = [
    "completo",
    "carregando",
    "erro",
    "desatualizadas",
    ...(auditoria.situacao === "em-processamento"
      ? [{ valor: "concluindo", rotulo: "Concluindo, com aviso" }]
      : []),
  ];
  const visao =
    um(query.visao) === "divergencias"
      ? "divergencias"
      : um(query.visao) === "itens"
        ? "itens"
        : "documentos";
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/auditorias/${auditoriaId}`}
        params={query}
        estados={estados}
      />
      <RelatorioDeAuditoria
        empresa={empresa}
        auditoria={auditoria}
        resumo={resumo}
        desconhecidos={itensDesconhecidos}
        visao={visao}
        documentos={lista}
        divergencias={divergencias}
        documentoAberto={aberto}
        params={query}
        estado={simulado(
          query,
          estados.map((e) => (typeof e === "string" ? e : e.valor)),
        )}
        versaoVigente={versaoVigente}
      />
    </>
  );
}
