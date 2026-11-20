import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { CompararCenarios } from "../../../../../../componentes/telas/transicao-comparar";
import { listarCenarios, projetarCenario } from "../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { lista } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Comparar Cenários");

// `ids` desconhecidos ou de outra Empresa são ignorados: com menos de dois a tela pede a escolha.
export default async function Comparar({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const todos = await listarCenarios(empresaId);
  const ids = lista(query.ids);
  const escolhidos = ids
    .map((id) => todos.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .slice(0, 3);
  const colunas = await Promise.all(
    escolhidos.map(async (cenario) => ({ cenario, transicao: await projetarCenario(cenario) })),
  );
  const idsTexto = escolhidos.map((c) => c.id).join(",");
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/transicao/comparar`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "desatualizadas"]}
      />
      <CompararCenarios
        empresa={empresa}
        colunas={colunas}
        estado={simulado(query)}
        versaoVigente={versaoVigente}
        ids={idsTexto}
      />
    </>
  );
}
