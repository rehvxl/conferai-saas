"use client";

import { formatarData, formatarMoeda } from "../../dominio/formatar";
import { calcularTransicao, entradaDaSimulacao } from "../../dominio/projecao";
import type {
  CargaAtual,
  Conta,
  EmpresaAtendida,
  ProjecaoDaEmpresa,
  Simulacao,
  VersaoDasTabelas,
} from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { PremissasDaTransicao, ResumoDaTransicao, TabelaDaTransicao } from "../transicao/comum";
import { barrasDaTransicao, descricaoDaTransicao } from "../transicao/series";
import { GraficoDeBarrasEmpilhadas } from "../ui/grafico";
import { SeloEstado } from "../ui/selo-estado";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { DocumentoDoRelatorio } from "./relatorio";
import { estadoVisual, Secao } from "./simulacao-comum";
import type { LinhaDeCenario } from "./transicao-cenarios";
import {
  AvisoDeSugeridosNaComparacao,
  CargaPorAno,
  GraficoDaComparacao,
  PremissasLadoALado,
  resumoDaComparacao,
} from "./transicao-comparar";
import { itensDaProjecao } from "./transicao-projecao";

type Voltar = { href: string; rotulo: string };

// O relatório gera o PDF: carregando é "gerando" e erro é falha na geração (7.2).
const Regiao = ({
  estado,
  voltar,
  children,
}: {
  estado: string;
  voltar: Voltar;
  children: React.ReactNode;
}) => (
  <RegiaoComEstados
    estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
    carregando={{ titulo: "Gerando o relatório", linhas: 6 }}
    erro={{
      titulo: "Não foi possível gerar o relatório",
      descricao: "O servidor não respondeu. Os dados da tela foram mantidos.",
      acao: { rotulo: voltar.rotulo, href: voltar.href },
    }}
    vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
  >
    {children}
  </RegiaoComEstados>
);

// ---- R1: relatório da transição de uma Simulação ------------------------------------------------

export const RelatorioDaSimulacao = ({
  conta,
  empresa,
  simulacao,
  carga,
  geradoEm,
  estado,
  voltar,
}: {
  conta: Conta;
  empresa: EmpresaAtendida;
  simulacao: Simulacao;
  carga?: CargaAtual;
  geradoEm: string;
  estado: string;
  voltar: Voltar;
}) => {
  const t = calcularTransicao(entradaDaSimulacao(simulacao, carga));
  return (
    <Regiao estado={estado} voltar={voltar}>
      <DocumentoDoRelatorio
        conta={conta}
        empresa={empresa}
        titulo={`Transição da reforma, Simulação ${simulacao.numero}`}
        subtitulo={
          <>
            operação de <span className="texto-codigo">{formatarData(simulacao.dataOperacao)}</span>
          </>
        }
        versao={simulacao.versao}
        geradoEm={geradoEm}
        voltar={voltar}
        paginas={[
          {
            chave: "tabela",
            conteudo: (
              <>
                <ResumoDaTransicao transicao={t} />
                <Secao titulo="Ano a ano, de 2026 a 2033">
                  <TabelaDaTransicao transicao={t} compacta />
                  <p className="texto-legenda text-grafite">
                    2026 é o ano de teste e 2033, o regime pleno.
                  </p>
                </Secao>
              </>
            ),
          },
          {
            chave: "grafico",
            conteudo: (
              <>
                <Secao titulo="Gráfico">
                  <GraficoDeBarrasEmpilhadas
                    titulo={
                      carga ? "Carga por ano, do antes a 2033" : "CBS e IBS por ano, de 2026 a 2033"
                    }
                    descricao={descricaoDaTransicao(t)}
                    {...barrasDaTransicao(t)}
                  />
                </Secao>
                <Secao titulo="Premissas e o que não está coberto">
                  <PremissasDaTransicao transicao={t} />
                </Secao>
              </>
            ),
          },
        ]}
      />
    </Regiao>
  );
};

// ---- R4: relatório da comparação de Cenários ---------------------------------------------------

export const RelatorioDeCenarios = ({
  conta,
  empresa,
  cenarios,
  versao,
  geradoEm,
  estado,
  voltar,
}: {
  conta: Conta;
  empresa: EmpresaAtendida;
  cenarios: LinhaDeCenario[];
  versao: VersaoDasTabelas;
  geradoEm: string;
  estado: string;
  voltar: Voltar;
}) => (
  <Regiao estado={cenarios.length < 2 ? "erro" : estado} voltar={voltar}>
    <DocumentoDoRelatorio
      conta={conta}
      empresa={empresa}
      titulo="Transição da reforma, comparação de Cenários"
      subtitulo={`${cenarios.length} Cenários`}
      versao={{ id: versao.id, data: versao.data }}
      geradoEm={geradoEm}
      voltar={voltar}
      paginas={[
        {
          chave: "tabelas",
          conteudo: (
            <>
              <AvisoDeSugeridosNaComparacao cenarios={cenarios} />
              <Secao titulo="Premissas lado a lado">
                <PremissasLadoALado cenarios={cenarios} />
              </Secao>
              <Secao titulo="Carga total, ano a ano">
                <p className="texto-corpo max-w-prose">{resumoDaComparacao(cenarios)}</p>
                <CargaPorAno cenarios={cenarios} compacta />
              </Secao>
            </>
          ),
        },
        {
          chave: "grafico",
          conteudo: (
            <Secao titulo="Gráfico">
              <GraficoDaComparacao cenarios={cenarios} />
            </Secao>
          ),
        },
      ]}
    />
  </Regiao>
);

// ---- R5: relatório da Projeção da Empresa ------------------------------------------------------

const ITENS_NO_PDF = 10;

export const RelatorioDaProjecao = ({
  conta,
  empresa,
  projecao,
  geradoEm,
  estado,
  voltar,
}: {
  conta: Conta;
  empresa: EmpresaAtendida;
  projecao: ProjecaoDaEmpresa;
  geradoEm: string;
  estado: string;
  voltar: Voltar;
}) => {
  const t = projecao.transicao;
  const itens = itensDaProjecao(projecao.linhas, projecao.ufDestino, projecao.cargaAtual);
  const sugeridos = projecao.linhas.filter(
    (l) => l.estado === "sugerida" || l.estado === "a-revisar",
  ).length;
  const colunas: Coluna<(typeof itens)[number]>[] = [
    { id: "item", titulo: "Item", celula: (i) => i.descricao },
    {
      id: "estado",
      titulo: "Estado",
      celula: (i) => <SeloEstado estado={estadoVisual(i.estado)} />,
    },
    { id: "base", titulo: "Base anual", tipo: "numero", celula: (i) => formatarMoeda(i.base) },
    {
      id: "2033",
      titulo: "CBS e IBS em 2033",
      tipo: "numero",
      celula: (i) => formatarMoeda(i.em2033),
    },
  ];
  return (
    <Regiao estado={estado} voltar={voltar}>
      <DocumentoDoRelatorio
        conta={conta}
        empresa={empresa}
        titulo="Transição da reforma, projeção da Empresa atendida"
        subtitulo={`${projecao.linhas.length} Itens do catálogo`}
        versao={projecao.versao}
        geradoEm={geradoEm}
        voltar={voltar}
        paginas={[
          {
            chave: "tabela",
            conteudo: (
              <>
                <ResumoDaTransicao transicao={t} />
                <Secao titulo="Ano a ano, de 2026 a 2033">
                  <TabelaDaTransicao transicao={t} compacta />
                  <p className="texto-legenda text-grafite">
                    2026 é o ano de teste e 2033, o regime pleno.
                  </p>
                </Secao>
                {sugeridos > 0 && (
                  <p className="texto-legenda text-grafite">
                    {sugeridos} Itens entram com Classificação apenas sugerida, e{" "}
                    {projecao.fora.semClassificacao} sem Classificação e {projecao.fora.semVolume}{" "}
                    sem volume ficam de fora.
                  </p>
                )}
              </>
            ),
          },
          {
            chave: "grafico",
            conteudo: (
              <>
                <Secao titulo="Gráfico">
                  <GraficoDeBarrasEmpilhadas
                    titulo={
                      t.antes
                        ? "Carga por ano, do antes a 2033"
                        : "CBS e IBS por ano, de 2026 a 2033"
                    }
                    descricao={descricaoDaTransicao(t)}
                    {...barrasDaTransicao(t)}
                  />
                </Secao>
                <Secao titulo="Maiores Itens da Projeção">
                  <TabelaDensa
                    rotulo="Maiores Itens da Projeção"
                    colunas={colunas}
                    linhas={itens.slice(0, ITENS_NO_PDF)}
                    idDa={(i) => i.itemId}
                    rotuloDaLinha={(i) => i.descricao}
                    alturaMaxima="max-h-none"
                  />
                  {itens.length > ITENS_NO_PDF && (
                    <p className="texto-legenda text-grafite">
                      Os outros {itens.length - ITENS_NO_PDF} Itens estão na planilha.
                    </p>
                  )}
                </Secao>
                <Secao titulo="Premissas e o que não está coberto">
                  <PremissasDaTransicao transicao={t} />
                </Secao>
              </>
            ),
          },
        ]}
      />
    </Regiao>
  );
};
