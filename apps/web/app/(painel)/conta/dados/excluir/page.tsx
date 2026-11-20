import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { TelaExcluirConta } from "../../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../../componentes/ui/cabecalho-pagina";
import { listarEmpresasRecentes } from "../../../../../dominio/fonte";
import { simulado } from "../../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Excluir Conta" };

export default async function Excluir({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const empresas = await listarEmpresasRecentes();
  const itens = empresas.reduce((s, e) => s + e.totalItens, 0);
  const s = simulado(params, ["completo", "gratuito", "carregando", "erro"]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/conta/dados/excluir"
        params={params}
        estados={[
          { valor: "completo", rotulo: "Com Assinatura ativa" },
          { valor: "gratuito", rotulo: "Sem Assinatura" },
          "carregando",
          "erro",
        ]}
      />
      <CabecalhoPagina titulo="Excluir Conta" />
      <TelaExcluirConta
        contagens={{ empresas: empresas.length, itens, classificacoes: itens, simulacoes: 6 }}
        assinaturaAtiva={s === "completo"}
        estado={s === "carregando" || s === "erro" ? s : "completo"}
      />
    </div>
  );
}
