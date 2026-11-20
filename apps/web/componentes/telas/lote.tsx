"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData, formatarInteiro } from "../../dominio/formatar";
import type { EmpresaAtendida } from "../../dominio/tipos";
import type { LoteDeClassificacao } from "../../dominio/tipos-onda4";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoResponsabilidade } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo } from "../ui/campo";
import { CampoArquivo } from "../ui/campo-arquivo";
import { Definicoes } from "../ui/definicoes";
import { FaixaTarefa } from "../ui/faixa-tarefa";
import { MedidorUso } from "../ui/medidor-uso";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { Secao } from "./tabelas-comum";

const n = formatarInteiro;
const link = "text-nota underline underline-offset-2 rounded-sm";
const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);

// ---- L1 Lote de Classificação em andamento e concluído -----------------------------------------

export const TelaLote = ({
  empresa,
  lote,
  estado,
  renovaEm,
}: {
  empresa: EmpresaAtendida;
  lote: LoteDeClassificacao;
  estado: string;
  renovaEm: string;
}) => {
  const [cancelado, setCancelado] = useState(false);
  const [repetindo, setRepetindo] = useState(false);
  const itens = `/empresas/${empresa.id}/itens`;
  const classificados = lote.feitos;
  const semClassificacao = lote.total - classificados - lote.falhas.length;
  const andamento = lote.situacao === "em-andamento" && !cancelado;
  const parou = lote.situacao === "interrompido-pelo-limite";

  const colunas: Coluna<LoteDeClassificacao["falhas"][number]>[] = [
    { id: "linha", titulo: "Linha", tipo: "numero", celula: (f) => f.linha },
    { id: "descricao", titulo: "Item", celula: (f) => f.descricao },
    { id: "motivo", titulo: "Motivo", celula: (f) => f.motivo },
  ];

  return (
    <RegiaoComEstados
      estado={estado}
      carregando={{ titulo: "Abrindo o lote", linhas: 5 }}
      vazio={{
        titulo: "Este lote não tem Itens",
        descricao: "O arquivo não trouxe linhas para classificar.",
        acao: { rotulo: "Iniciar outro lote", href: `${itens}/lotes/novo` },
      }}
      erro={{
        titulo: "Não foi possível abrir o lote",
        descricao: "O servidor não respondeu. O lote continua rodando; nada foi perdido.",
        acao: { rotulo: "Tentar de novo", href: `${itens}/lotes/${lote.id}` },
      }}
    >
      <div className="flex flex-col gap-6">
        {andamento && (
          <FaixaTarefa
            titulo="Classificando o lote"
            feitos={lote.feitos}
            total={lote.total}
            versaoId={lote.versao.id}
            aoCancelar={() => setCancelado(true)}
          />
        )}
        {cancelado && (
          <Aviso
            tom="aviso"
            titulo={`Lote cancelado em ${n(lote.feitos)} de ${n(lote.total)} Itens`}
            acao={
              <Botao asChild variante="secundario">
                <Link href={`${itens}/lotes/novo`}>Iniciar outro lote</Link>
              </Botao>
            }
          >
            Os {n(lote.feitos)} Itens já classificados continuam sugeridos. Os demais seguem sem
            Classificação.
          </Aviso>
        )}
        {lote.situacao === "concluido" && (
          <Aviso tom="sucesso" titulo={`Lote concluído: ${n(lote.total)} Itens classificados`}>
            Todos ficaram sugeridos. Nenhum foi confirmado: a confirmação é sua, Item por Item.
          </Aviso>
        )}
        {lote.situacao === "com-falhas" && (
          <Aviso
            tom="aviso"
            titulo={`Lote concluído com ${lote.falhas.length} falhas em ${n(lote.total)} Itens`}
          >
            Os {n(classificados)} Itens classificados ficaram sugeridos. As falhas estão abaixo e
            podem ser repetidas sem refazer o resto.
          </Aviso>
        )}
        {parou && (
          <Aviso
            tom="aviso"
            titulo={`O lote parou ao atingir o limite do Plano: ${n(lote.feitos)} de ${n(lote.total)} Itens`}
            acao={verPlano}
          >
            Os {n(semClassificacao)} Itens restantes ficaram sem Classificação. O consumo do lote
            conta no limite mensal, que renova em {formatarData(renovaEm)}. Ler, editar e exportar
            continuam disponíveis.
          </Aviso>
        )}

        <Secao titulo="Resumo">
          <Definicoes
            itens={[
              {
                rotulo: "Itens no arquivo",
                valor: <span className="texto-numero">{n(lote.total)}</span>,
              },
              {
                rotulo: andamento ? "Classificados até agora" : "Classificados",
                valor: <span className="texto-numero">{n(classificados)}</span>,
              },
              {
                rotulo: "Sugeridos",
                valor: (
                  <>
                    <span className="texto-numero">{n(lote.sugeridos)}</span> sugeridas, das quais{" "}
                    <span className="texto-numero">{n(lote.aRevisar)}</span> a revisar
                  </>
                ),
              },
              {
                rotulo: "Origem",
                valor: (
                  <>
                    <span className="texto-numero">{n(lote.porRegra)}</span> por regra da tabela,{" "}
                    <span className="texto-numero">{n(lote.porIa)}</span> por IA
                  </>
                ),
              },
              ...(lote.falhas.length
                ? [
                    {
                      rotulo: "Falhas",
                      valor: <span className="texto-numero">{lote.falhas.length}</span>,
                    },
                  ]
                : []),
              ...(!andamento && semClassificacao > 0
                ? [
                    {
                      rotulo: "Sem Classificação",
                      valor: <span className="texto-numero">{n(semClassificacao)}</span>,
                    },
                  ]
                : []),
              { rotulo: "Confirmados", valor: <span className="texto-numero">0</span> },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Botao asChild variante="primario">
              <Link href={`${itens}?estado=a-revisar`}>
                Revisar os {n(lote.aRevisar)} a revisar
              </Link>
            </Botao>
            <Botao asChild variante="secundario">
              <Link href={`${itens}?estado=sugerida`}>Ver todos os sugeridos</Link>
            </Botao>
          </div>
          {lote.sugeridos > 0 && <AvisoResponsabilidade />}
        </Secao>

        {lote.falhas.length > 0 && (
          <Secao titulo="Falhas">
            {repetindo ? (
              <FaixaTarefa
                titulo="Repetindo as falhas"
                feitos={6}
                total={lote.falhas.length}
                versaoId={lote.versao.id}
                aoCancelar={() => setRepetindo(false)}
              />
            ) : (
              <div>
                <Botao variante="secundario" onClick={() => setRepetindo(true)}>
                  Repetir só as {lote.falhas.length} falhas
                </Botao>
              </div>
            )}
            <TabelaDensa
              rotulo="Falhas do lote"
              colunas={colunas}
              linhas={lote.falhas}
              idDa={(f) => String(f.linha)}
              rotuloDaLinha={(f) => `linha ${f.linha}`}
              alturaMaxima="max-h-none"
              atalhos={false}
            />
          </Secao>
        )}

        <BlocoRastreabilidade
          versao={lote.versao}
          extras={[
            { rotulo: "Arquivo", valor: lote.arquivo },
            {
              rotulo: "Iniciado em",
              valor: <span className="texto-codigo">{formatarData(lote.iniciadoEm)}</span>,
            },
            {
              rotulo: "Consumo do limite",
              valor: <span className="texto-numero">{n(lote.consumo)} Classificações</span>,
            },
          ]}
        />
        <p className="texto-legenda text-grafite">
          Você pode sair desta tela: avisamos em{" "}
          <Link href="/avisos" className={link}>
            Avisos
          </Link>{" "}
          quando o lote terminar.
        </p>
      </div>
    </RegiaoComEstados>
  );
};

// ---- L1 Início do lote -------------------------------------------------------------------------

export const TelaNovoLote = ({
  empresa,
  estado,
  uso,
  renovaEm,
}: {
  empresa: EmpresaAtendida;
  estado: string;
  uso: { usadas: number; limite: number };
  renovaEm: string;
}) => {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<string | null>(null);
  const linhas = 1240;
  const folga = estado === "folga";
  const restantes = folga ? 5000 : uso.limite - uso.usadas;
  const cabe = linhas <= restantes;
  const itens = `/empresas/${empresa.id}/itens`;
  return (
    <RegiaoComEstados
      estado={estado === "folga" ? "completo" : estado}
      carregando={{ titulo: "Lendo o arquivo", linhas: 4 }}
      vazio={{
        titulo: "O arquivo não tem linhas",
        descricao: "Envie uma planilha com pelo menos uma descrição de Item.",
        acao: { rotulo: "Escolher outro arquivo", href: `${itens}/lotes/novo` },
      }}
      erro={{
        titulo: "Não foi possível ler o arquivo",
        descricao:
          "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo.",
        acao: { rotulo: "Escolher outro arquivo", href: `${itens}/lotes/novo` },
      }}
    >
      <div className="flex max-w-3xl flex-col gap-6">
        <Secao titulo="Arquivo">
          <Campo
            rotulo="Planilha de Itens"
            ajuda="CSV ou XLSX. As colunas são lidas como na importação: descrição, NCM ou NBS e unidade."
          >
            {(p) => (
              <CampoArquivo
                {...p}
                accept=".csv,.xlsx"
                onChange={(e) => setArquivo(e.target.files?.[0]?.name ?? null)}
              />
            )}
          </Campo>
          <p className="texto-legenda text-grafite">
            Para até algumas centenas de linhas, a{" "}
            <Link href={`${itens}/importar`} className={link}>
              importação comum
            </Link>{" "}
            já traz o resultado na hora.
          </p>
        </Secao>

        {arquivo && (
          <Secao titulo="O que vai acontecer">
            <Definicoes
              itens={[
                { rotulo: "Arquivo", valor: arquivo },
                {
                  rotulo: "Linhas lidas",
                  valor: <span className="texto-numero">{n(linhas)}</span>,
                },
                {
                  rotulo: "Versão das tabelas",
                  valor: <span className="texto-codigo">T-0043, 03/11/2026</span>,
                },
              ]}
            />
            <ol className="texto-corpo flex max-w-prose list-decimal flex-col gap-1 pl-5">
              <li>
                Os Itens entram no catálogo de {empresa.nomeCurto} e são classificados em segundo
                plano.
              </li>
              <li>
                O resultado não é imediato. Você pode sair da tela; avisamos em Avisos ao concluir.
              </li>
              <li>Toda Classificação do lote fica sugerida. Nada é confirmado por você.</li>
            </ol>
            <MedidorUso
              rotulo="Classificações no mês"
              usadas={uso.usadas}
              limite={uso.limite}
              renovacao={formatarData(renovaEm)}
              className="max-w-md"
            />
            {!cabe && (
              <Aviso
                tom="aviso"
                titulo={`O lote tem ${n(linhas)} Itens e restam ${n(restantes)} Classificações no mês`}
                acao={verPlano}
              >
                O lote classifica {n(restantes)} Itens e para; os demais ficam sem Classificação até
                a renovação, em {formatarData(renovaEm)}. Cada Classificação concluída conta no
                limite.
              </Aviso>
            )}
            <div>
              <Botao
                variante="primario"
                onClick={() => router.push(`${itens}/lotes/${cabe ? "l_8c4n6" : "l_9d1k5"}`)}
              >
                Iniciar lote
              </Botao>
            </div>
          </Secao>
        )}
      </div>
    </RegiaoComEstados>
  );
};
