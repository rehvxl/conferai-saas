"use client";

import Link from "next/link";
import { formatarCodigo, formatarData } from "../../dominio/formatar";
import type { CodigoDaTabela, VersaoListada } from "../../dominio/tipos";
import { montarUrl } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { CitacaoBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import { AvisoIlustrativo, Desatualizadas, link, nomes, Secao, semEstado } from "./tabelas-comum";

// ---- T3 Detalhe de um código -------------------------------------------------------------------

export const DetalheDoCodigo = ({
  codigo,
  versao,
  desatualizada,
  ilustrativo,
}: {
  codigo: CodigoDaTabela;
  versao: VersaoListada;
  desatualizada: boolean;
  // Tabela sem API ainda: o código é de exemplo.
  ilustrativo: boolean;
}) => {
  const urlDaTabela = `/tabelas/${codigo.tabela}`;
  const classificacoes = codigo.classificacoes ?? [];
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {desatualizada && <Desatualizadas versao={versao} desde={versao.data} />}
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
        {ilustrativo ? (
          <ul>
            {codigo.versoesEmQueMuda.map((v) => (
              <li key={v} className="border-b border-divisor py-2 texto-codigo">
                {v}
              </li>
            ))}
          </ul>
        ) : (
          <p className="texto-corpo text-grafite">
            O histórico por código chega com a comparação entre Versões (#24).
          </p>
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

// ---- T4 Versões das tabelas --------------------------------------------------------------------

export const ListaDeVersoes = ({
  versoes,
  desatualizada,
}: {
  // Vazia quando a carga inicial ainda não criou a primeira Versão.
  versoes: VersaoListada[];
  desatualizada: boolean;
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
      celula: (v) => (
        <Link href={montarUrl("/tabelas", {}, { versao: v.id })} className={link}>
          Consultar as tabelas desta Versão
        </Link>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      {desatualizada && versoes[0] && (
        <Desatualizadas versao={versoes[0]} desde={versoes[0].data} />
      )}
      <p className="texto-corpo">
        <Link href="/tabelas/versoes/comparar" className={link}>
          Comparar Versões e ver o impacto nos Itens
        </Link>{" "}
        <span className="texto-legenda text-grafite">(protótipo com dados ilustrativos, #24)</span>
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
