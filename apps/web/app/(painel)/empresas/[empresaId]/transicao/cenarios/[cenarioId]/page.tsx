import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { EditorDeCenario } from "../../../../../../../componentes/telas/transicao-cenario";
import { itensDoCatalogoParaCenario, obterCenario } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Cenário");

export default async function Cenario({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; cenarioId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, cenarioId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const cenario = await obterCenario(empresaId, cenarioId);
  if (!cenario) notFound();
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/transicao/cenarios/${cenarioId}`}
        params={query}
        estados={[
          "completo",
          "carregando",
          { valor: "erro-motor", rotulo: "Erro do motor" },
          "limite",
          "desatualizadas",
        ]}
      />
      <EditorDeCenario
        // O Cenário é estado local da tela: trocar de Cenário recomeça o formulário.
        key={cenario.id}
        empresa={empresa}
        cenario={cenario}
        catalogo={await itensDoCatalogoParaCenario(empresaId)}
        versaoVigente={versaoVigente}
        estado={simulado(query)}
      />
    </>
  );
}
