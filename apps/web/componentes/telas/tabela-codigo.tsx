"use client";

import Link from "next/link";
import { formatarData } from "../../dominio/formatar";
import type { CodigoDaTabela, VersaoDasTabelas } from "../../dominio/tipos";
import { montarUrl } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { CitacaoBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import { AvisoDoGratuito, Desatualizadas, link, nomes, Secao, semEstado } from "./tabelas-comum";

// ---- T3 Detalhe de um código -------------------------------------------------------------------

export const DetalheDoCodigo = ({
  codigo,
  versao,
  estado,
}: {
  codigo: CodigoDaTabela;
  versao: VersaoDasTabelas;
  estado: string;
}) => (
  <RegiaoComEstados
    estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
    carregando={{ titulo: "Carregando o código", linhas: 5 }}
    erro={{
      titulo: "Não foi possível carregar o código",
      descricao: "O servidor não respondeu.",
      acao: {
        rotulo: "Tentar de novo",
        href: `/tabelas/${codigo.tabela}/${encodeURIComponent(codigo.codigo)}`,
      },
    }}
    vazio={semEstado}
  >
    <div className="flex max-w-3xl flex-col gap-6">
      {estado === "desatualizadas" && <Desatualizadas versao={versao} />}
      <div className="flex flex-col gap-1">
        <h1 className="texto-titulo-pagina">
          {nomes[codigo.tabela]} <span className="texto-codigo">{codigo.codigo}</span>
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
      <Secao titulo="Versões em que este código muda">
        {codigo.versoesEmQueMuda.length === 0 ? (
          <p className="texto-corpo text-grafite">Este código não mudou nas Versões guardadas.</p>
        ) : (
          <ul>
            {codigo.versoesEmQueMuda.map((v) => (
              <li key={v} className="border-b border-divisor py-2">
                <Link
                  href={montarUrl(
                    `/tabelas/${codigo.tabela}/${encodeURIComponent(codigo.codigo)}`,
                    {},
                    { versao: v },
                  )}
                  className={`${link} texto-codigo`}
                >
                  {v}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Secao>
      <p className="texto-corpo">
        <Link href={`/tabelas/${codigo.tabela}?versao=${versao.id}`} className={link}>
          Voltar para a tabela {nomes[codigo.tabela]}
        </Link>
      </p>
    </div>
  </RegiaoComEstados>
);

// ---- T4 Versões das tabelas --------------------------------------------------------------------

export const ListaDeVersoes = ({
  versoes,
  estado,
}: {
  versoes: VersaoDasTabelas[];
  estado: string;
}) => {
  const gratuito = estado === "limite";
  const visiveis = gratuito ? versoes.filter((v) => v.vigente) : versoes;
  const ordenadas = [...versoes].sort((a, b) => a.dataIso.localeCompare(b.dataIso));
  const anterior = (v: VersaoDasTabelas) =>
    ordenadas[ordenadas.findIndex((x) => x.id === v.id) - 1];
  const ok = estado === "completo" || estado === "limite" || estado === "desatualizadas";
  const colunas: Coluna<VersaoDasTabelas>[] = [
    { id: "versao", titulo: "Versão", tipo: "codigo", celula: (v) => v.id },
    { id: "data", titulo: "Data", tipo: "codigo", celula: (v) => v.data },
    { id: "situacao", titulo: "Situação", celula: (v) => (v.vigente ? "Vigente" : "Anterior") },
    {
      id: "acrescentados",
      titulo: "Acrescentados",
      tipo: "numero",
      celula: (v) => v.resumo.acrescentados,
    },
    { id: "removidos", titulo: "Removidos", tipo: "numero", celula: (v) => v.resumo.removidos },
    { id: "alterados", titulo: "Alterados", tipo: "numero", celula: (v) => v.resumo.alterados },
    {
      id: "acoes",
      titulo: "Ações",
      celula: (v) => (
        <span className="flex flex-wrap gap-x-3">
          {anterior(v) && (
            <Link
              href={`/tabelas/versoes/comparar?de=${anterior(v)?.id}&para=${v.id}`}
              className={link}
            >
              Comparar com a anterior
            </Link>
          )}
          <Link href={`/tabelas/versoes/${v.id}/impacto`} className={link}>
            Ver impacto
          </Link>
        </span>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      {estado === "desatualizadas" && <Desatualizadas versao={versoes[0] as VersaoDasTabelas} />}
      {gratuito && <AvisoDoGratuito />}
      <TabelaDensa
        rotulo="Versões das tabelas"
        colunas={colunas}
        linhas={ok ? visiveis : []}
        idDa={(v) => v.id}
        rotuloDaLinha={(v) => `Versão ${v.id}`}
        alturaMaxima="max-h-none"
        regiao={
          ok ? undefined : (
            <RegiaoComEstados
              estado={estado}
              carregando={{ titulo: "Carregando as Versões", linhas: 4 }}
              vazio={{
                titulo: "Nenhuma Versão das tabelas guardada ainda",
                descricao: "A carga inicial das tabelas oficiais cria a primeira Versão.",
                acao: { rotulo: "Verificar de novo", href: "/tabelas/versoes" },
              }}
              erro={{
                titulo: "Não foi possível carregar as Versões",
                descricao: "O servidor não respondeu. Nada foi alterado.",
                acao: { rotulo: "Tentar de novo", href: "/tabelas/versoes" },
              }}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
    </div>
  );
};
