"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatarCodigo, formatarData, formatarInteiro } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { CodigoDaTabela, NomeTabela, VersaoListada } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Campo, Select } from "../ui/campo";
import { Paginacao } from "../ui/paginacao";
import { nomeDaVersao, SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";

import {
  AvisoForaDoIntervalo,
  AvisoIlustrativo,
  ConsultaPorData,
  Desatualizadas,
  link,
  nomes,
  semEstado,
} from "./tabelas-comum";

// ---- T1 Consulta de tabelas --------------------------------------------------------------------

export const IndiceDeTabelas = ({
  tabelas,
  vigente,
  versaoNaUrl,
  sincronizacao,
}: {
  // `ilustrativa`: a tabela ainda não tem API; nome, descrição e total são de exemplo.
  tabelas: {
    id: NomeTabela;
    nome: string;
    descricao: string;
    total: number;
    ilustrativa?: boolean;
  }[];
  // A Versão consultada (a vigente, ou a pedida em `?versao=`). Sem nenhuma guardada ainda, a região
  // mostra o estado vazio.
  vigente?: VersaoListada;
  // Quando a URL pede uma Versão, os links para as tabelas a carregam.
  versaoNaUrl?: string;
  sincronizacao: Sincronizacao;
}) => {
  const colunas: Coluna<(typeof tabelas)[number]>[] = [
    {
      id: "tabela",
      titulo: "Tabela",
      celula: (t) => (
        <Link href={montarUrl(`/tabelas/${t.id}`, {}, { versao: versaoNaUrl })} className={link}>
          {t.nome}
        </Link>
      ),
    },
    {
      id: "descricao",
      titulo: "O que traz",
      celula: (t) => (
        <>
          {t.descricao}
          {t.ilustrativa && (
            <span className="texto-rotulo text-aviso-texto">
              {" "}
              Dados ilustrativos, sem API ainda.
            </span>
          )}
        </>
      ),
    },
    { id: "total", titulo: "Códigos", tipo: "numero", celula: (t) => formatarInteiro(t.total) },
  ];
  return (
    <div className="flex flex-col gap-4">
      {vigente && sincronizacao.desatualizada && (
        <Desatualizadas versao={vigente} desde={sincronizacao.desde} />
      )}
      {vigente && (
        <BlocoRastreabilidade
          versao={vigente}
          extras={[
            { rotulo: "Situação", valor: vigente.vigente ? "Vigente" : "Anterior" },
            {
              rotulo: "Código da Receita",
              valor: <span className="texto-codigo">{vigente.codigoReceita}</span>,
            },
          ]}
        />
      )}
      <p className="texto-corpo">
        <Link href="/tabelas/versoes" className={link}>
          Versões das tabelas
        </Link>
        , com o que mudou entre elas. Para empresas do Simples Nacional, veja{" "}
        <Link href="/tabelas/simples-nacional" className={link}>
          atividades e Classificação por data
        </Link>
        .
      </p>
      <TabelaDensa
        rotulo="Tabelas oficiais"
        colunas={colunas}
        linhas={vigente ? tabelas : []}
        idDa={(t) => t.id}
        rotuloDaLinha={(t) => t.nome}
        alturaMaxima="max-h-none"
        regiao={
          vigente ? undefined : (
            <RegiaoComEstados
              estado="vazio"
              vazio={{
                titulo: "As tabelas ainda não foram carregadas",
                descricao:
                  "A carga inicial das tabelas oficiais ainda não terminou. Volte em alguns minutos.",
                acao: { rotulo: "Verificar de novo", href: "/tabelas" },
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

// ---- T2 Tabela ---------------------------------------------------------------------------------

export const ConsultaDeTabela = ({
  tabela,
  pagina,
  versao,
  versoes,
  params,
  sincronizacao,
  ilustrativa,
  comDetalhe,
  foraDoIntervalo,
  intervalo,
}: {
  tabela: NomeTabela;
  pagina: { linhas: CodigoDaTabela[]; total: number; pagina: number; paginas: number };
  versao: VersaoListada;
  versoes: VersaoListada[];
  params: Params;
  sincronizacao: Sincronizacao;
  // Tabela sem API ainda: linhas de exemplo, ditas na tela.
  ilustrativa: boolean;
  // O CST não tem detalhe: o código se repete com vigências diferentes.
  comDetalhe: boolean;
  foraDoIntervalo?: string;
  intervalo: { de: string; ate: string };
}) => {
  const router = useRouter();
  const base = `/tabelas/${tabela}`;
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const regiao: "vazio" | "vazio-filtro" | "completo" =
    pagina.total > 0 ? "completo" : params.q ? "vazio-filtro" : "vazio";
  const colunas: Coluna<CodigoDaTabela>[] = [
    {
      id: "codigo",
      titulo: "Código",
      tipo: "codigo",
      celula: (c) =>
        comDetalhe ? (
          <Link
            href={montarUrl(`${base}/${encodeURIComponent(c.codigo)}`, {}, { versao: versao.id })}
            className={link}
          >
            {formatarCodigo(tabela, c.codigo)}
          </Link>
        ) : (
          formatarCodigo(tabela, c.codigo)
        ),
    },
    { id: "descricao", titulo: "Descrição", celula: (c) => c.descricao },
    {
      id: "desde",
      titulo: "Vigente desde",
      tipo: "codigo",
      celula: (c) => formatarData(c.vigenteDesde),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      {sincronizacao.desatualizada && (
        <Desatualizadas versao={versao} desde={sincronizacao.desde} />
      )}
      {ilustrativa && (
        <AvisoIlustrativo>
          A tabela {nomes[tabela]} ainda não tem API: os códigos abaixo são de exemplo. A Versão
          consultada é a real.
        </AvisoIlustrativo>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <p className="flex flex-col gap-1">
          <span className="texto-rotulo">Versão das tabelas consultada</span>
          <SeloVersaoTabelas versao={versao} desatualizada={sincronizacao.desatualizada} />
        </p>
        <Campo rotulo="Trocar de Versão">
          {(p) => (
            <Select
              {...p}
              value={versao.id}
              onValueChange={(v) =>
                router.replace(
                  montarUrl(base, params, { versao: v, em: undefined, pagina: undefined }),
                )
              }
              opcoes={versoes.map((v) => ({
                valor: v.id,
                rotulo: `${nomeDaVersao(v)}, ${v.data}${v.vigente ? ", vigente" : ""}`,
              }))}
            />
          )}
        </Campo>
        <ConsultaPorData base={base} params={params} />
      </div>
      {foraDoIntervalo && <AvisoForaDoIntervalo data={foraDoIntervalo} intervalo={intervalo} />}
      <div className="max-w-md">
        <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="Código ou descrição" />
      </div>
      <TabelaDensa
        rotulo={`Códigos de ${nomes[tabela]}`}
        colunas={colunas}
        linhas={regiao === "completo" ? pagina.linhas : []}
        idDa={(c) => `${c.codigo}-${c.vigenteDesde}`}
        rotuloDaLinha={(c) => formatarCodigo(tabela, c.codigo)}
        aoAbrir={
          comDetalhe
            ? (c) =>
                router.push(
                  montarUrl(`${base}/${encodeURIComponent(c.codigo)}`, {}, { versao: versao.id }),
                )
            : undefined
        }
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              vazio={{
                titulo: `A tabela ${nomes[tabela]} está vazia nesta Versão`,
                descricao: "Escolha outra Versão das tabelas.",
                acao: { rotulo: "Ver a Versão vigente", href: base },
              }}
              vazioDeFiltro={{
                titulo: "Nenhum código encontrado",
                descricao: "Confira o texto ou procure por outra parte da descrição.",
                acao: { rotulo: "Limpar a busca", href: montarUrl(base, params, { q: undefined }) },
              }}
              erro={semEstado}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
      {regiao === "completo" && (
        <Paginacao
          pagina={pagina.pagina}
          paginas={pagina.paginas}
          hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : n })}
        />
      )}
    </div>
  );
};
