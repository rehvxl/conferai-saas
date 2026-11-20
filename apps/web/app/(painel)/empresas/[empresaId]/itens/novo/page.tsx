import { FormularioNovoItem } from "../../../../../../componentes/telas/item-novo";
import { CabecalhoPagina } from "../../../../../../componentes/ui/cabecalho-pagina";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";

export const generateMetadata = tituloDaEmpresa("Novo Item");

export default async function NovoItem({ params }: { params: Promise<{ empresaId: string }> }) {
  const { empresa } = await contextoDaEmpresa((await params).empresaId);
  return (
    <>
      <CabecalhoPagina
        titulo="Novo Item"
        descricao="O NCM ou o NBS é opcional: sem ele, a Classificação parte da descrição."
      />
      <FormularioNovoItem empresa={empresa} />
    </>
  );
}
