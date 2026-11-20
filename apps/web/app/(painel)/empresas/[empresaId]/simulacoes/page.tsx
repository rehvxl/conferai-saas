import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { ListaDeSimulacoes } from "../../../../../componentes/telas/simulacao";
import { apiIntegrada, ErroDaApi } from "../../../../../dominio/api";
import { listarSimulacoes } from "../../../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../../../dominio/simulacao-contexto";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { inteiro, um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Simulações");

const semSimulacoes = { linhas: [], total: 0, pagina: 1, paginas: 1, totalSalvas: 0 };

export default async function Simulacoes({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente: vigenteDoPrototipo } = await contextoDaEmpresa(empresaId);
  const integrada = apiIntegrada();
  let pagina: Awaited<ReturnType<typeof listarSimulacoes>> = semSimulacoes;
  let contexto: Awaited<ReturnType<typeof contextoDaSimulacao>> | undefined;
  let estado = integrada ? "completo" : simulado(query);
  try {
    [pagina, contexto] = await Promise.all([
      listarSimulacoes(empresaId, {
        q: um(query.q),
        desatualizadas: query.desatualizadas === "1",
        pagina: inteiro(query.pagina),
      }),
      contextoDaSimulacao(),
    ]);
    if (contexto.uso?.situacao === "atingido") estado = "limite";
  } catch (erro) {
    // Com a API, a falha dela é o estado de erro da tela; sem ela os dados são locais e não falham.
    if (!(erro instanceof ErroDaApi)) throw erro;
    estado = "erro";
  }
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/simulacoes`}
          params={query}
          estados={["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"]}
        />
      )}
      <ListaDeSimulacoes
        empresa={empresa}
        pagina={pagina}
        params={query}
        estado={estado}
        versaoVigente={contexto?.versaoVigente ?? vigenteDoPrototipo}
        totalSalvas={pagina.totalSalvas}
        integrado={integrada}
        uso={contexto?.uso}
        sincronizacao={contexto?.sincronizacao}
      />
    </>
  );
}
