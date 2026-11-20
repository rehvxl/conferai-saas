import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { PaginaDoItem } from "../../../../../../componentes/telas/item-pagina";
import { apiIntegrada } from "../../../../../../dominio/api";
import { obterItem } from "../../../../../../dominio/fonte";
import { obterUsoDeClassificacoes } from "../../../../../../dominio/fonte-api";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Item");

const estados = [
  "completo",
  "carregando",
  "erro",
  "limite",
  { valor: "gasto-ia", rotulo: "Limite de gasto de IA" },
  { valor: "erro-ia", rotulo: "Erro da IA" },
  "desatualizadas",
];

// A página inteira de I2: a mesma informação do painel da lista, na mesma ordem. É também o destino no
// celular, onde o painel da lista vira a página.
export default async function ItemEmPagina({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; itemId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, itemId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const item = await obterItem(empresaId, itemId);
  if (!item) notFound();
  const integrada = apiIntegrada();
  const uso = integrada ? await obterUsoDeClassificacoes() : undefined;
  const s = integrada
    ? uso?.atingido
      ? "limite"
      : "completo"
    : simulado(
        query,
        estados.map((e) => (typeof e === "string" ? e : e.valor)),
      );
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/itens/${itemId}`}
          params={query}
          estados={estados}
        />
      )}
      <PaginaDoItem
        item={item}
        empresa={empresa}
        versaoVigente={versaoVigente}
        estado={s}
        tabelasDesatualizadas={s === "desatualizadas"}
        integrado={integrada}
        usoDeClassificacoes={uso}
      />
    </>
  );
}
