import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { ListaDeSimulacoes } from "../../../../../componentes/telas/simulacao";
import { listarSimulacoes } from "../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { inteiro, um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Simulações");

export default async function Simulacoes({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const pagina = await listarSimulacoes(empresaId, {
    q: um(query.q),
    desatualizadas: query.desatualizadas === "1",
    pagina: inteiro(query.pagina),
  });
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/simulacoes`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"]}
      />
      <ListaDeSimulacoes
        empresa={empresa}
        pagina={pagina}
        params={query}
        estado={simulado(query)}
        versaoVigente={versaoVigente}
        totalSalvas={pagina.totalSalvas}
      />
    </>
  );
}
