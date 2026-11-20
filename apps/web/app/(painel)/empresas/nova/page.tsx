import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { FormularioNovaEmpresa } from "../../../../componentes/telas/empresa-nova";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Nova Empresa atendida" };

export default async function NovaEmpresa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const s = simulado(params, ["completo", "limite", "erro"]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/empresas/nova"
        params={params}
        estados={["completo", "limite", { valor: "erro", rotulo: "Consulta do CNPJ indisponível" }]}
      />
      <CabecalhoPagina
        titulo="Nova Empresa atendida"
        descricao="Digite o CNPJ. Para testar, use 00.000.009/0001-00 (ativo) ou 00.000.010/0001-27 (baixado)."
      />
      <FormularioNovaEmpresa limite={s === "limite"} consultaIndisponivel={s === "erro"} />
    </div>
  );
}
