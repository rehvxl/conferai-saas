import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaChavesDeApi } from "../../../../componentes/telas/chaves-api";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { dataDeHoje } from "../../../../dominio/fonte";
import { listarChavesDeApi, obterConsumoDaApi } from "../../../../dominio/fonte-onda4";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Chaves de API" };

const estados = [
  "completo",
  { valor: "vazio", rotulo: "Sem chaves" },
  { valor: "sem-plano", rotulo: "Sem Plano de API" },
  { valor: "limite", rotulo: "Limite do mês atingido" },
  "carregando",
  "erro",
];
const validos = estados.map((e) => (typeof e === "string" ? e : e.valor));

export default async function ChavesDeApi({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const s = simulado(params, validos);
  const [chaves, consumo, hoje] = await Promise.all([
    listarChavesDeApi(),
    obterConsumoDaApi(),
    dataDeHoje(),
  ]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo base="/conta/chaves-api" params={params} estados={estados} />
      <CabecalhoPagina
        titulo="Chaves de API"
        descricao="Ligue o seu sistema à API do Conferai. Consumo e limites vêm do Plano de API."
      />
      <TelaChavesDeApi chaves={chaves} consumo={consumo} estado={s} hoje={hoje} />
    </div>
  );
}
