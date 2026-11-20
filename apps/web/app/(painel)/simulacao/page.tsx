import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { FormularioDeSimulacao } from "../../../componentes/telas/simulacao-nova";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada, ErroDaApi } from "../../../dominio/api";
import { versaoVigente as vigenteDoPrototipo } from "../../../dominio/fixtures";
import { listarEmpresasRecentes } from "../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../dominio/simulacao-contexto";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Simulação avulsa" };

const estados = [
  "completo",
  "carregando",
  "erro",
  "limite",
  "desatualizadas",
  { valor: "erro-motor", rotulo: "Erro do motor" },
];

export default async function SimulacaoAvulsa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const integrada = apiIntegrada();
  let empresas: Awaited<ReturnType<typeof listarEmpresasRecentes>> = [];
  let contexto: Awaited<ReturnType<typeof contextoDaSimulacao>> | undefined;
  let estado = integrada
    ? "completo"
    : simulado(
        query,
        estados.map((e) => (typeof e === "string" ? e : e.valor)),
      );
  try {
    [empresas, contexto] = await Promise.all([listarEmpresasRecentes(), contextoDaSimulacao()]);
    if (contexto.uso?.situacao === "atingido") estado = "limite";
  } catch (erro) {
    if (!(erro instanceof ErroDaApi)) throw erro;
    estado = "erro";
  }
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!integrada && <ControlesPrototipo base="/simulacao" params={query} estados={estados} />}
      <CabecalhoPagina
        titulo="Simulação avulsa"
        descricao="Simule sem Empresa atendida, digitando os códigos à mão. Depois, salve numa Empresa atendida."
      />
      <FormularioDeSimulacao
        itens={[]}
        preSelecionados={[]}
        versaoVigente={contexto?.versaoVigente ?? vigenteDoPrototipo}
        estado={estado}
        empresas={empresas}
        semClassificacao={0}
        integrado={integrada}
        hoje={contexto?.hoje ?? "2026-11-19"}
        uso={contexto?.uso}
        sincronizacao={contexto?.sincronizacao}
      />
    </div>
  );
}
