import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { NovaAuditoria } from "../../../../../../componentes/telas/auditoria-nova";
import { obterAuditoria } from "../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { um } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Nova Auditoria");

const estados = [
  "completo",
  { valor: "carregando", rotulo: "Enviando" },
  { valor: "erro", rotulo: "Arquivos com problema" },
  { valor: "gratuito", rotulo: "Plano Gratuito" },
];

export default async function NovaAuditoriaPagina({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const refeita = um(query.refazer)
    ? await obterAuditoria(empresaId, um(query.refazer) as string)
    : null;
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/auditorias/nova`}
        params={query}
        estados={estados}
      />
      <NovaAuditoria
        // A chave refaz o estado inicial quando o estado simulado muda de `?simular=`.
        key={`${simulado(query)}-${refeita?.auditoria.id ?? ""}`}
        empresa={empresa}
        estado={simulado(
          query,
          estados.map((e) => (typeof e === "string" ? e : e.valor)),
        )}
        versaoVigente={versaoVigente}
        refazer={
          refeita
            ? { numero: refeita.auditoria.numero, documentos: refeita.auditoria.totalDocumentos }
            : undefined
        }
      />
    </>
  );
}
