import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { FormularioDeSimulacao } from "../../../../../../componentes/telas/simulacao-nova";
import { CabecalhoPagina } from "../../../../../../componentes/ui/cabecalho-pagina";
import { itensParaSimular, listarEmpresasRecentes } from "../../../../../../dominio/fonte";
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
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const [itens, empresas] = await Promise.all([
    itensParaSimular(empresaId),
    listarEmpresasRecentes(),
  ]);
  const s = simulado(
    query,
    estados.map((e) => (typeof e === "string" ? e : e.valor)),
  );
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/simulacoes/nova`}
        params={query}
        estados={estados}
      />
      <CabecalhoPagina
        titulo="Nova Simulação"
        descricao="Escolha Itens do catálogo, informe os valores e simule CBS, IBS e Imposto Seletivo."
      />
      <FormularioDeSimulacao
        empresa={empresa}
        itens={itens}
        preSelecionados={lista(query.item)}
        versaoVigente={versaoVigente}
        estado={s}
        empresas={empresas}
        semClassificacao={empresa.pendencias.semClassificacao}
      />
    </>
  );
}
