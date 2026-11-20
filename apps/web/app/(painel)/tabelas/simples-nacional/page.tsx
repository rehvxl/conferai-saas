import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { ConsultaSimplesNacional } from "../../../../componentes/telas/simples-nacional";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { intervaloDasVersoes, versaoVigenteEm } from "../../../../dominio/fonte";
import { consultarAtividadesDoSimples } from "../../../../dominio/fonte-onda4";
import { montarUrl, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";
import { versaoConsultada } from "../../../../prototipo/tabelas";

export const metadata: Metadata = { title: "Simples Nacional, Tabelas" };

const base = "/tabelas/simples-nacional";
const anexos = ["Anexo I", "Anexo II", "Anexo III", "Anexo IV", "Anexo V"];

export default async function SimplesNacional({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const em = um(query.em);
  const intervalo = await intervaloDasVersoes();
  let foraDoIntervalo: string | undefined;
  if (em) {
    // A data resolve para a Versão vigente nela e a URL passa a ter `versao` (D4).
    const v = await versaoVigenteEm(em);
    if (v) redirect(montarUrl(base, query, { em: undefined, versao: v.id }));
    foraDoIntervalo = em;
  }
  const { versao } = await versaoConsultada(um(query.versao));
  const anexo = anexos.includes(um(query.anexo) ?? "") ? um(query.anexo) : undefined;
  const atividades = await consultarAtividadesDoSimples({ q: um(query.q), anexo });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base={base}
        params={query}
        estados={[
          "completo",
          "carregando",
          "vazio",
          "erro",
          { valor: "limite", rotulo: "Plano Gratuito" },
          "desatualizadas",
        ]}
      />
      <CabecalhoPagina
        titulo="Simples Nacional"
        descricao="Atividades e Classificação aplicáveis a empresas do Simples Nacional, por data."
      />
      <ConsultaSimplesNacional
        atividades={atividades}
        anexos={anexos}
        versao={versao}
        params={query}
        estado={simulado(query)}
        foraDoIntervalo={foraDoIntervalo}
        intervalo={intervalo}
      />
    </div>
  );
}
