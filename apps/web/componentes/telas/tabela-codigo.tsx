"use client";

import Link from "next/link";
import { formatarCodigo, formatarData } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { CodigoDaTabela, MudancaNoHistorico, VersaoListada } from "../../dominio/tipos";
import { montarUrl } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { CitacaoBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { SeloMudanca } from "../ui/selo-mudanca";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import {
  AvisoIlustrativo,
  ConsultaPorData,
  Desatualizadas,
  link,
  nomes,
  Secao,
  semEstado,
} from "./tabelas-comum";

// ---- T3 Detalhe de um código -------------------------------------------------------------------

// Código consultado numa data: o que a vigência dele diz sobre aquele dia (datas civis ISO comparam como texto).
const situacaoNaData = (em: string, desde: string, ate?: string) =>
  em < desde
    ? `Em ${formatarData(em)} este código ainda não vigorava: vigora desde ${formatarData(desde)}.`
    : ate && em > ate
      ? `Em ${formatarData(em)} este código já não vigorava: vigorou até ${formatarData(ate)}.`
      : `Em ${formatarData(em)} este código estava vigente.`;

export const DetalheDoCodigo = ({
  codigo,
  versao,
  sincronizacao,
  ilustrativo,
  em,
}: {
  codigo: CodigoDaTabela;
  versao: VersaoListada;
  sincronizacao: Sincronizacao;
  // Tabela sem API ainda: o código é de exemplo.
  ilustrativo: boolean;
  // Data pedida na URL; a Versão mostrada é a vigente nela.
  em?: string;
}) => {
  const urlDaTabela = `/tabelas/${codigo.tabela}`;
  const classificacoes = codigo.classificacoes ?? [];
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {sincronizacao.desatualizada && (
        <Desatualizadas versao={versao} desde={sincronizacao.desde} />
      )}
      {ilustrativo && (
        <AvisoIlustrativo>
          A tabela {nomes[codigo.tabela]} ainda não tem API: este código é de exemplo.
        </AvisoIlustrativo>
      )}
      <div className="flex flex-col gap-1">
        <h1 className="texto-titulo-pagina">
          {nomes[codigo.tabela]}{" "}
          <span className="texto-codigo">{formatarCodigo(codigo.tabela, codigo.codigo)}</span>
        </h1>
        <p className="texto-corpo text-grafite">{codigo.descricao}</p>
      </div>
      {!ilustrativo && (
        <ConsultaPorData base={`${urlDaTabela}/${encodeURIComponent(codigo.codigo)}`} params={{}} />
      )}
      {em && (
        <Aviso tom="info" titulo={`Consultado como era em ${formatarData(em)}`}>
          {situacaoNaData(em, codigo.vigenteDesde, codigo.vigenteAte)} Versão das tabelas vigente na
          data: {nomeDaVersao(versao)}.
        </Aviso>
      )}
      <BlocoRastreabilidade
        versao={versao}
        baseLegal={codigo.baseLegal}
        extras={[
          {
            rotulo: "Vigente desde",
            valor: <span className="texto-codigo">{formatarData(codigo.vigenteDesde)}</span>,
          },
          ...(codigo.vigenteAte
            ? [
                {
                  rotulo: "Vigente até",
                  valor: <span className="texto-codigo">{formatarData(codigo.vigenteAte)}</span>,
                },
              ]
            : []),
          ...(codigo.fundamentacaoLegal
            ? [{ rotulo: "Fundamentação legal", valor: codigo.fundamentacaoLegal }]
            : []),
        ]}
      />
      {codigo.baseLegal && <CitacaoBaseLegal {...codigo.baseLegal} />}
      {codigo.regras.length > 0 && (
        <Secao titulo="Regras associadas">
          <Definicoes
            itens={codigo.regras.map((r) => ({
              rotulo: r.rotulo,
              valor: <span className="texto-codigo">{r.valor}</span>,
            }))}
          />
        </Secao>
      )}
      {classificacoes.length > 0 && (
        <Secao titulo="Classificações tributárias vinculadas">
          <TabelaDensa
            rotulo="cClassTrib vinculados"
            colunas={
              [
                {
                  id: "cclasstrib",
                  titulo: "cClassTrib",
                  tipo: "codigo",
                  celula: (c) => (
                    <Link
                      href={montarUrl(
                        `/tabelas/cclasstrib/${encodeURIComponent(c.codigo)}`,
                        {},
                        { versao: versao.id },
                      )}
                      className={link}
                    >
                      {c.codigo}
                    </Link>
                  ),
                },
                { id: "cst", titulo: "CST", tipo: "codigo", celula: (c) => c.situacaoCodigo },
                { id: "descricao", titulo: "Descrição", celula: (c) => c.descricao },
                {
                  id: "fundamentacao",
                  titulo: "Fundamentação legal",
                  celula: (c) => c.fundamentacaoLegal,
                },
                {
                  id: "desde",
                  titulo: "Vigente desde",
                  tipo: "codigo",
                  celula: (c) => formatarData(c.vigenteDesde),
                },
              ] satisfies Coluna<(typeof classificacoes)[number]>[]
            }
            linhas={classificacoes}
            idDa={(c) => `${c.codigo}-${c.vigenteDesde}`}
            rotuloDaLinha={(c) => c.codigo}
            alturaMaxima="max-h-none"
          />
        </Secao>
      )}
      <Secao titulo="Versões em que este código muda">
        {codigo.historico ? (
          <HistoricoDoCodigo historico={codigo.historico} />
        ) : (
          <ul>
            {codigo.versoesEmQueMuda.map((v) => (
              <li key={v} className="border-b border-divisor py-2 texto-codigo">
                {v}
              </li>
            ))}
          </ul>
        )}
      </Secao>
      <p className="texto-corpo">
        <Link href={`${urlDaTabela}?versao=${versao.id}`} className={link}>
          Voltar para a tabela {nomes[codigo.tabela]}
        </Link>
      </p>
    </div>
  );
};

const HistoricoDoCodigo = ({ historico }: { historico: MudancaNoHistorico[] }) =>
  historico.length === 0 ? (
    <p className="texto-corpo text-grafite">
      Este código não mudou em nenhuma das Versões guardadas.
    </p>
  ) : (
    <ul>
      {historico.map((m) => (
        <li key={m.versao.id} className="flex flex-col gap-1 border-b border-divisor py-2">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link
              href={`/tabelas/versoes/comparar?de=${m.versaoAnteriorId}&para=${m.versao.id}`}
              className={link}
            >
              {nomeDaVersao(m.versao)}
            </Link>
            <span className="texto-codigo">{m.versao.data}</span>
            <SeloMudanca mudanca={m.tipo} />
          </p>
          {m.campos.length > 0 && (
            <ul className="texto-legenda text-grafite">
              {m.campos.map((c) => (
                <li key={c.rotulo}>
                  {c.rotulo}: <span className="texto-codigo">{c.antes ?? "não havia"}</span>
                  {" → "}
                  <span className="texto-codigo">{c.depois ?? "deixou de existir"}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );

// ---- T4 Versões das tabelas --------------------------------------------------------------------

export const ListaDeVersoes = ({
  versoes,
  sincronizacao,
}: {
  // Da mais nova para a mais antiga; vazia quando a carga inicial ainda não criou a primeira Versão.
  versoes: VersaoListada[];
  sincronizacao: Sincronizacao;
}) => {
  const colunas: Coluna<VersaoListada>[] = [
    { id: "versao", titulo: "Versão", tipo: "codigo", celula: (v) => nomeDaVersao(v) },
    { id: "data", titulo: "Publicada em", tipo: "codigo", celula: (v) => v.data },
    {
      id: "receita",
      titulo: "Código da Receita",
      tipo: "codigo",
      celula: (v) => v.codigoReceita ?? "",
    },
    { id: "situacao", titulo: "Situação", celula: (v) => (v.vigente ? "Vigente" : "Anterior") },
    {
      id: "acoes",
      titulo: "Ações",
      celula: (v) => {
        const anterior = versoes[versoes.indexOf(v) + 1];
        return (
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href={montarUrl("/tabelas", {}, { versao: v.id })} className={link}>
              Consultar as tabelas desta Versão
            </Link>
            {anterior && (
              <Link
                href={`/tabelas/versoes/comparar?de=${anterior.id}&para=${v.id}`}
                className={link}
              >
                Comparar com a anterior
              </Link>
            )}
          </span>
        );
      },
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      {sincronizacao.desatualizada && versoes[0] && (
        <Desatualizadas versao={versoes[0]} desde={sincronizacao.desde} />
      )}
      <p className="texto-corpo">
        <Link href="/tabelas/versoes/comparar" className={link}>
          Comparar duas Versões
        </Link>
      </p>
      <TabelaDensa
        rotulo="Versões das tabelas"
        colunas={colunas}
        linhas={versoes}
        idDa={(v) => v.id}
        rotuloDaLinha={(v) => nomeDaVersao(v)}
        alturaMaxima="max-h-none"
        regiao={
          versoes.length > 0 ? undefined : (
            <RegiaoComEstados
              estado="vazio"
              vazio={{
                titulo: "Nenhuma Versão das tabelas guardada ainda",
                descricao: "A carga inicial das tabelas oficiais cria a primeira Versão.",
                acao: { rotulo: "Verificar de novo", href: "/tabelas/versoes" },
              }}
              erro={semEstado}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
    </div>
  );
};
