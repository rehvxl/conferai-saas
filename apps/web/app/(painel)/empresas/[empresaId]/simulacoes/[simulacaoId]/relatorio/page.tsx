import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { RelatorioDaSimulacao } from "../../../../../../../componentes/telas/relatorios";
import {
  dataDeHoje,
  obterCargaAtualDaSimulacao,
  obterConta,
  obterSimulacao,
} from "../../../../../../../dominio/fonte";
import { lerPercentual } from "../../../../../../../dominio/projecao";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { um } from "../../../../../../../prototipo/params";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Relatório da transição");

export default async function Relatorio({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; simulacaoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, simulacaoId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const simulacao = await obterSimulacao(empresaId, simulacaoId);
  if (!simulacao) notFound();
  // A carga atual que o contador editou na tela vem na URL; sem ela vale a salva na Simulação.
  const federal = lerPercentual(um(query.federal) ?? "");
  const subnacional = lerPercentual(um(query.subnacional) ?? "");
  const carga =
    federal && subnacional ? { federal, subnacional } : await obterCargaAtualDaSimulacao(simulacao);
  const base = `/empresas/${empresaId}/simulacoes/${simulacao.id}/relatorio`;
  return (
    <>
      <ControlesPrototipo base={base} params={query} estados={["completo", "carregando", "erro"]} />
      <RelatorioDaSimulacao
        conta={await obterConta()}
        empresa={empresa}
        simulacao={simulacao}
        carga={carga}
        geradoEm={await dataDeHoje()}
        estado={simulado(query)}
        voltar={{
          href: `/empresas/${empresaId}/simulacoes/${simulacao.id}?visao=transicao`,
          rotulo: "Voltar à transição",
        }}
      />
    </>
  );
}
