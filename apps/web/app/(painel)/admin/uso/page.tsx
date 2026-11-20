import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { UsoEIA } from "../../../../componentes/telas/admin";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import {
  listarContasDoAdmin,
  obterLimiteDeGastoPadrao,
  todasAsContasDoAdmin,
} from "../../../../dominio/fonte";
import { ehDonoDoProduto } from "../../../../dominio/fonte-api";
import { inteiro, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Uso e custo de IA" };

export default async function Uso({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const s = simulado(query, ["completo", "carregando", "vazio", "erro"]);
  if (!(await ehDonoDoProduto())) notFound();
  const todas = await todasAsContasDoAdmin();
  const ordem = um(query.ordem) === "custo" ? "custo" : "uso";
  const base = await listarContasDoAdmin({ pagina: 1 });
  const ordenadas = [...todas].sort((a, b) =>
    ordem === "custo"
      ? Number(b.custoDeIaNoMes) - Number(a.custoDeIaNoMes)
      : b.usoDeIaNoMes - a.usoDeIaNoMes,
  );
  const tamanho = 10;
  const pagina = inteiro(query.pagina);
  const contas = {
    linhas: ordenadas.slice((pagina - 1) * tamanho, pagina * tamanho),
    total: s === "vazio" ? 0 : base.total,
    pagina,
    paginas: Math.max(1, Math.ceil(ordenadas.length / tamanho)),
  };
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/admin/uso"
        params={query}
        estados={["completo", "carregando", "vazio", "erro"]}
      />
      <CabecalhoPagina
        titulo="Uso e custo de IA"
        descricao="Contas por Plano, uso e custo de IA no mês e o limite de gasto por Conta."
      />
      <UsoEIA
        contas={contas}
        todas={todas}
        params={query}
        estado={s}
        limitePadrao={await obterLimiteDeGastoPadrao()}
      />
    </div>
  );
}
