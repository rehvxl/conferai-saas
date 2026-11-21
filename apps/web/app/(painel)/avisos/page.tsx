import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { CentralDeAvisos } from "../../../componentes/telas/avisos";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../dominio/api";
import { listarAvisos } from "../../../dominio/fonte";
import { um } from "../../../prototipo/params";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Avisos" };

export default async function Avisos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const lidos = um(query.lidos);
  const avisos = await listarAvisos({
    tipo: um(query.tipo),
    lidos: lidos === "0" || lidos === "1" ? lidos : undefined,
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!apiIntegrada() && (
        <ControlesPrototipo
          base="/avisos"
          params={query}
          estados={["completo", "carregando", "vazio", "erro", "limite"]}
        />
      )}
      <CabecalhoPagina
        titulo="Avisos"
        descricao="O registro de tudo o que avisamos: Versões das tabelas que afetam seus Itens, limites do Plano e pagamentos."
      />
      <CentralDeAvisos avisos={avisos} params={query} estado={simulado(query)} />
    </div>
  );
}
