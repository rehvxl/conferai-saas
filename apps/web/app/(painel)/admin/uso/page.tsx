import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { UsoEIA } from "../../../../componentes/telas/admin";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../../dominio/api";
import { obterUsoDeIa } from "../../../../dominio/fonte";
import { ehDonoDoProduto } from "../../../../dominio/fonte-api";
import { inteiro, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Uso e custo de IA" };

// Só o dono do produto; para qualquer outra Conta a rota responde "não encontrado". Com `API_URL` o resumo e a
// lista (ordenada e paginada pela API) vêm da API; sem ela, dos dados ilustrativos do protótipo.
export default async function Uso({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const integrada = apiIntegrada();
  const s = integrada ? "completo" : simulado(query, ["completo", "carregando", "vazio", "erro"]);
  if (!(await ehDonoDoProduto())) notFound();
  const uso = await obterUsoDeIa({
    pagina: inteiro(query.pagina),
    ordem: um(query.ordem) === "custo" ? "custo" : "uso",
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!integrada && (
        <ControlesPrototipo
          base="/admin/uso"
          params={query}
          estados={["completo", "carregando", "vazio", "erro"]}
        />
      )}
      <CabecalhoPagina
        titulo="Uso e custo de IA"
        descricao="Contas por Plano, uso e custo de IA no mês e o limite de gasto por Conta."
      />
      <UsoEIA
        porPlano={uso.porPlano}
        contas={{ ...uso.contas, total: s === "vazio" ? 0 : uso.contas.total }}
        params={query}
        estado={s}
        limitePadrao={uso.limitePadrao}
      />
    </div>
  );
}
