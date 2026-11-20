import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { TelaItens } from "../../../../../componentes/telas/itens";
import { listarItens, obterItem } from "../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { inteiro, lista, um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Itens");

const estados = [
  "completo",
  "carregando",
  "vazio",
  "erro",
  "limite",
  { valor: "gasto-ia", rotulo: "Limite de gasto de IA" },
  "desatualizadas",
  { valor: "tarefa", rotulo: "Tarefa em segundo plano" },
];

export default async function Itens({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const [pagina, itemAberto] = await Promise.all([
    listarItens(empresaId, {
      q: um(query.q),
      estado: lista(query.estado),
      afetadosPor: um(query.afetadosPor),
      ordem: um(query.ordem),
      pagina: inteiro(query.pagina),
    }),
    um(query.item) ? obterItem(empresaId, um(query.item) as string) : null,
  ]);
  const s = simulado(
    query,
    estados.map((e) => (typeof e === "string" ? e : e.valor)),
  );
  return (
    <>
      <ControlesPrototipo base={`/empresas/${empresaId}/itens`} params={query} estados={estados} />
      <TelaItens
        empresa={empresa}
        pagina={pagina}
        params={query}
        estado={s}
        versaoVigente={versaoVigente}
        itemAberto={itemAberto}
        tabelasDesatualizadas={s === "desatualizadas"}
      />
    </>
  );
}
