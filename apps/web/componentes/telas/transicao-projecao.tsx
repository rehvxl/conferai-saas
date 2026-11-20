"use client";

import Link from "next/link";
import { useState } from "react";
import { formatarMoeda } from "../../dominio/formatar";
import { anoDe, calcularTransicao, entradaDoCenario, ufsDeDestino } from "../../dominio/projecao";
import type { EmpresaAtendida, LinhaDaProjecao, ProjecaoDaEmpresa } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import {
  AvisoSemCargaAtual,
  CamposDaCargaAtual,
  ExportarTransicao,
  MensagemDeExportacao,
  PremissasDaTransicao,
  ResumoDaTransicao,
  TabelaDaTransicao,
  usarCargaAtual,
} from "../transicao/comum";
import { barrasDaTransicao, descricaoDaTransicao } from "../transicao/series";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { Campo, Select } from "../ui/campo";
import { GraficoDeBarrasEmpilhadas } from "../ui/grafico";
import { SeloEstado } from "../ui/selo-estado";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { estadoVisual, link, Secao } from "./simulacao-comum";
import { abasDaTransicao } from "./transicao-cenarios";

const ufs = ufsDeDestino.map((u) => ({ valor: u, rotulo: u }));

export const itensDaProjecao = (
  linhas: LinhaDaProjecao[],
  uf: string,
  cargaAtual?: ProjecaoDaEmpresa["cargaAtual"],
) =>
  linhas
    .map((l) => ({
      ...l,
      em2033: anoDe(
        calcularTransicao(entradaDoCenario({ itens: [l], ufDestino: uf, cargaAtual })),
        2033,
      ).novos,
    }))
    .sort((a, b) => Number(b.base) - Number(a.base));

// ---- R5 Projeção agregada da Empresa atendida --------------------------------------------------

// O catálogo inteiro da Empresa com os volumes informados, somado ano a ano. Item sem Classificação ou
// sem volume fica de fora e a tela diz quantos; Item apenas sugerido entra e a tela avisa.
export const ProjecaoDaEmpresaTela = ({
  empresa,
  projecao,
  estado,
  totalItens,
}: {
  empresa: EmpresaAtendida;
  projecao: ProjecaoDaEmpresa;
  estado: string;
  totalItens: number;
}) => {
  const base = `/empresas/${empresa.id}/transicao/projecao`;
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [uf, setUf] = useState(projecao.ufDestino);
  const carga = usarCargaAtual(projecao.cargaAtual);
  const t = calcularTransicao(
    entradaDoCenario({ itens: projecao.linhas, ufDestino: uf, cargaAtual: carga.carga }),
  );
  const regiao: "carregando" | "vazio" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : projecao.linhas.length === 0
        ? "vazio"
        : "completo";
  const sugeridos = projecao.linhas.filter(
    (l) => l.estado === "sugerida" || l.estado === "a-revisar",
  ).length;
  const confirmados = projecao.linhas.length - sugeridos;
  const itens = itensDaProjecao(projecao.linhas, uf, carga.carga);

  const colunas: Coluna<(typeof itens)[number]>[] = [
    { id: "item", titulo: "Item", celula: (i) => i.descricao },
    {
      id: "estado",
      titulo: "Estado da Classificação",
      celula: (i) => <SeloEstado estado={estadoVisual(i.estado)} />,
    },
    { id: "volume", titulo: "Volume mensal", tipo: "numero", celula: (i) => i.quantidadeMensal },
    {
      id: "valor",
      titulo: "Valor unitário",
      tipo: "numero",
      celula: (i) => formatarMoeda(i.valorUnitario),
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
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo="Transição da reforma"
        descricao={`Projeção de ${empresa.nomeCurto} a partir do catálogo e dos volumes informados.`}
        acoes={
          regiao === "completo" ? (
            <ExportarTransicao
              hrefPdf={`${base}/relatorio`}
              aoPlanilha={() =>
                setMensagem("Planilha gerada com as colunas da tela e o bloco de rastreabilidade.")
              }
            />
          ) : undefined
        }
      />
      {abasDaTransicao(empresa.id, "projecao")}
      <MensagemDeExportacao mensagem={mensagem} aoDispensar={() => setMensagem(null)} />
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas
          ultimaSincronizacao="12/11/2026"
          versaoId={projecao.versao.id}
        />
      )}
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Projetando a Empresa atendida", linhas: 6 }}
        vazio={{
          titulo:
            totalItens === 0
              ? "Esta Empresa atendida ainda não tem catálogo"
              : "Nenhum Item com Classificação e volume",
          descricao:
            totalItens === 0
              ? "A Projeção parte dos Itens do catálogo. Cadastre ou importe os Itens, classifique-os e informe os volumes."
              : "Classifique os Itens e informe o volume mensal de cada um para projetar a Empresa atendida.",
          acao: {
            rotulo: totalItens === 0 ? "Importar planilha de Itens" : "Ver os Itens",
            href: `/empresas/${empresa.id}/itens${totalItens === 0 ? "/importar" : ""}`,
          },
        }}
        erro={{
          titulo: "Não foi possível projetar a Empresa atendida",
          descricao: "O motor não respondeu. Os volumes informados foram mantidos.",
          acao: { rotulo: "Tentar de novo", href: base },
        }}
      >
        <div className="flex flex-col gap-6">
          <BlocoRastreabilidade
            versao={projecao.versao}
            extras={[
              {
                rotulo: "Itens na Projeção",
                valor: (
                  <>
                    <span className="texto-numero">{projecao.linhas.length}</span> de{" "}
                    <span className="texto-numero">{totalItens}</span>
                  </>
                ),
              },
              {
                rotulo: "Classificações usadas",
                valor: `${confirmados} confirmadas, ${sugeridos} sugeridas`,
              },
              { rotulo: "Cronograma", valor: `Da Versão ${projecao.versao.id}, de 2026 a 2033` },
              { rotulo: "Base legal", valor: "Do cClassTrib de cada Item, na Classificação" },
            ]}
          />
          {sugeridos > 0 && (
            <Aviso
              tom="aviso"
              titulo={`${sugeridos} Itens entram na Projeção com Classificação apenas sugerida`}
            >
              Eles pesam no total como se estivessem certos. Confirme as Classificações no painel de
              cada Item para a Projeção não depender de algo não confirmado.
            </Aviso>
          )}
          {projecao.fora.semClassificacao + projecao.fora.semVolume > 0 && (
            <Aviso tom="info" titulo="Parte do catálogo ficou de fora da Projeção">
              <span className="texto-numero">{projecao.fora.semClassificacao}</span> Itens sem
              Classificação (
              <Link
                href={`/empresas/${empresa.id}/itens?estado=sem-classificacao`}
                className={link}
              >
                classificar
              </Link>
              ) e <span className="texto-numero">{projecao.fora.semVolume}</span> Itens sem volume
              informado não entram nos totais.
            </Aviso>
          )}
          <Secao titulo="Premissas">
            <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
              <Campo rotulo="UF de destino das vendas">
                {(p) => <Select {...p} value={uf} onValueChange={setUf} opcoes={ufs} />}
              </Campo>
            </div>
            <CamposDaCargaAtual c={carga} />
          </Secao>
          {!carga.carga && <AvisoSemCargaAtual />}
          <Secao titulo="Ano a ano, de 2026 a 2033">
            <ResumoDaTransicao transicao={t} />
            <TabelaDaTransicao transicao={t} />
          </Secao>
          <Secao titulo="Gráfico">
            <GraficoDeBarrasEmpilhadas
              titulo={
                carga.carga ? "Carga por ano, do antes a 2033" : "CBS e IBS por ano, de 2026 a 2033"
              }
              descricao={descricaoDaTransicao(t)}
              {...barrasDaTransicao(t)}
            />
          </Secao>
          <Secao titulo="Itens na Projeção">
            <TabelaDensa
              rotulo="Itens da Projeção, do maior para o menor valor anual"
              colunas={colunas}
              linhas={itens}
              idDa={(i) => i.itemId}
              rotuloDaLinha={(i) => i.descricao}
              alturaMaxima="max-h-96"
            />
          </Secao>
          <Secao titulo="Premissas e o que não está coberto">
            <PremissasDaTransicao transicao={t} />
          </Secao>
        </div>
      </RegiaoComEstados>
    </div>
  );
};
