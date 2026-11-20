import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { FormularioDeSimulacao } from "../../../../../../componentes/telas/simulacao-nova";
import { CabecalhoPagina } from "../../../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada, ErroDaApi } from "../../../../../../dominio/api";
import { itensParaSimular, listarEmpresasRecentes } from "../../../../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../../../../dominio/simulacao-contexto";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { lista } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Nova Simulação");

const estados = [
  "completo",
  "carregando",
  "vazio",
  "erro",
  "limite",
  "desatualizadas",
  { valor: "erro-motor", rotulo: "Erro do motor" },
];

export default async function NovaSimulacao({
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
  let itens: Awaited<ReturnType<typeof itensParaSimular>> = [];
  let empresas: Awaited<ReturnType<typeof listarEmpresasRecentes>> = [];
  let contexto: Awaited<ReturnType<typeof contextoDaSimulacao>> | undefined;
  let s = integrada
    ? "completo"
    : simulado(
        query,
        estados.map((e) => (typeof e === "string" ? e : e.valor)),
      );
  try {
    [itens, empresas, contexto] = await Promise.all([
      itensParaSimular(empresaId),
      listarEmpresasRecentes(),
      contextoDaSimulacao(),
    ]);
    if (contexto.uso?.situacao === "atingido") s = "limite";
  } catch (erro) {
    // Com a API, a falha dela é o estado de erro da tela; sem ela os dados são locais e não falham.
    if (!(erro instanceof ErroDaApi)) throw erro;
    s = "erro";
  }
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/simulacoes/nova`}
          params={query}
          estados={estados}
        />
      )}
      <CabecalhoPagina
        titulo="Nova Simulação"
        descricao="Escolha Itens do catálogo, informe os valores e simule CBS, IBS e Imposto Seletivo."
      />
      <FormularioDeSimulacao
        empresa={empresa}
        itens={itens}
        preSelecionados={lista(query.item)}
        versaoVigente={contexto?.versaoVigente ?? vigenteDoPrototipo}
        estado={s}
        empresas={empresas}
        semClassificacao={empresa.pendencias.semClassificacao}
        integrado={integrada}
        hoje={contexto?.hoje ?? "2026-11-19"}
        uso={contexto?.uso}
        sincronizacao={contexto?.sincronizacao}
      />
    </>
  );
}
