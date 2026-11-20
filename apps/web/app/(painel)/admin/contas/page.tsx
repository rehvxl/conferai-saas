import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { ContasEPlanos } from "../../../../componentes/telas/admin";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { listarConcessoes, listarContasDoAdmin, obterConta } from "../../../../dominio/fonte";
import { inteiro, lista, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Contas e Planos" };

// Só o dono do produto; para qualquer outra Conta a rota responde "não encontrado" (6.13).
export default async function ContasEPlanosPagina({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const s = simulado(query, ["completo", "carregando", "erro", "nao-dono"]);
  if (!(await obterConta()).dono || s === "nao-dono") notFound();
  const pagina = await listarContasDoAdmin({
    q: um(query.q),
    plano: lista(query.plano),
    origem: lista(query.origem),
    pagina: inteiro(query.pagina),
  });
  const aberta = pagina.linhas.find((c) => c.id === um(query.conta)) ?? null;
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/admin/contas"
        params={query}
        estados={[
          "completo",
          "carregando",
          "erro",
          { valor: "nao-dono", rotulo: "Conta que não é a do dono" },
        ]}
      />
      <CabecalhoPagina
        titulo="Contas e Planos"
        descricao="Quem tem cada Plano, de onde vem e as Contas de teste."
      />
      <ContasEPlanos
        pagina={pagina}
        params={query}
        estado={s}
        contaAberta={aberta}
        concessoes={await listarConcessoes()}
      />
    </div>
  );
}
