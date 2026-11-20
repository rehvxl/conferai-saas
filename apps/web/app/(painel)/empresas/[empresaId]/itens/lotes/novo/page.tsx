import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { TelaNovoLote } from "../../../../../../../componentes/telas/lote";
import { CabecalhoPagina } from "../../../../../../../componentes/ui/cabecalho-pagina";
import { obterUso } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Classificar em lote");

const estados = [
  { valor: "completo", rotulo: "Perto do limite" },
  { valor: "folga", rotulo: "Limite com folga" },
  { valor: "carregando", rotulo: "Lendo o arquivo" },
  { valor: "erro", rotulo: "Arquivo inválido" },
];

export default async function NovoLote({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const uso = await obterUso("pro-ativo");
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/itens/lotes/novo`}
        params={query}
        estados={estados}
      />
      <CabecalhoPagina
        titulo="Classificar em lote"
        descricao="Envie uma planilha grande e receba os Itens classificados em segundo plano."
      />
      <TelaNovoLote
        empresa={empresa}
        estado={simulado(
          query,
          estados.map((e) => e.valor),
        )}
        uso={{ usadas: uso.classificacoes.usadas, limite: uso.classificacoes.limite ?? 0 }}
        renovaEm={uso.renovaEm}
      />
    </>
  );
}
