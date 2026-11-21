import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaDados } from "../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../../dominio/api";
import { obterConta } from "../../../../dominio/fonte";
import { exigirContaDoPainel } from "../../../../dominio/sessao";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Dados e privacidade" };

export default async function Dados({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  if (apiIntegrada()) {
    const conta = await exigirContaDoPainel();
    return (
      <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
        <CabecalhoPagina titulo="Dados e privacidade" />
        <TelaDados
          integrado
          estado="completo"
          aceitoEm={conta.termosAceitosEm}
          versoes={
            conta.termosUsoVersaoAceita && conta.politicaPrivacidadeVersaoAceita
              ? {
                  termos: conta.termosUsoVersaoAceita,
                  politica: conta.politicaPrivacidadeVersaoAceita,
                }
              : undefined
          }
        />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/conta/dados"
        params={params}
        estados={["completo", "carregando", "erro"]}
      />
      <CabecalhoPagina titulo="Dados e privacidade" />
      <TelaDados aceitoEm={(await obterConta()).aceiteTermosEm} estado={simulado(params)} />
    </div>
  );
}
