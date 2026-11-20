"use client";

import { useEffect, useMemo } from "react";
import { formatarData } from "../../dominio/formatar";
import { calcularTransicao, entradaDaSimulacao } from "../../dominio/projecao";
import type { CargaAtual, Simulacao } from "../../dominio/tipos";
import {
  AvisoSemCargaAtual,
  CamposDaCargaAtual,
  PremissasDaTransicao,
  ResumoDaTransicao,
  TabelaDaTransicao,
  usarCargaAtual,
} from "../transicao/comum";
import { barrasDaTransicao, descricaoDaTransicao } from "../transicao/series";
import { GraficoDeBarrasEmpilhadas } from "../ui/grafico";
import { Secao } from "./simulacao-comum";

// ---- R1 Transição de uma Simulação (visão `transicao` de S4) -----------------------------------

// A operação da Simulação repetida em cada ano de 2026 a 2033. A tabela vem primeiro e o gráfico a
// repete (6.11); a carga atual é informada pelo contador e o resultado recalcula a cada mudança.
export const TransicaoDaSimulacao = ({
  simulacao,
  cargaInicial,
  aoMudarCarga,
}: {
  simulacao: Simulacao;
  cargaInicial?: CargaAtual;
  aoMudarCarga: (c: CargaAtual | undefined) => void;
}) => {
  const c = usarCargaAtual(cargaInicial);
  const federal = c.carga?.federal;
  const subnacional = c.carga?.subnacional;
  // Depende dos textos, não do objeto novo a cada render.
  const carga = useMemo(
    () => (federal && subnacional ? { federal, subnacional } : undefined),
    [federal, subnacional],
  );
  const t = useMemo(
    () => calcularTransicao(entradaDaSimulacao(simulacao, carga)),
    [simulacao, carga],
  );
  useEffect(() => aoMudarCarga(carga), [carga, aoMudarCarga]);
  return (
    <div className="flex flex-col gap-6">
      <Secao titulo="Carga atual informada">
        <CamposDaCargaAtual c={c} />
      </Secao>
      {!carga && <AvisoSemCargaAtual />}
      <Secao titulo="Ano a ano, de 2026 a 2033">
        <ResumoDaTransicao transicao={t} />
        <TabelaDaTransicao transicao={t} />
      </Secao>
      <Secao titulo="Gráfico">
        <GraficoDeBarrasEmpilhadas
          titulo={carga ? "Carga por ano, do antes a 2033" : "CBS e IBS por ano, de 2026 a 2033"}
          descricao={descricaoDaTransicao(t)}
          {...barrasDaTransicao(t)}
        />
      </Secao>
      <Secao titulo="Premissas e o que não está coberto">
        <PremissasDaTransicao
          transicao={t}
          linhas={[
            {
              rotulo: "Operação",
              valor: (
                <>
                  Simulação <span className="texto-codigo">{simulacao.numero}</span>,{" "}
                  <span className="texto-numero">{simulacao.itens.length}</span> Itens, de{" "}
                  <span className="texto-codigo">{formatarData(simulacao.dataOperacao)}</span>,
                  repetida em cada ano
                </>
              ),
            },
          ]}
        />
      </Secao>
    </div>
  );
};
