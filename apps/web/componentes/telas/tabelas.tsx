"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData } from "../../dominio/formatar";
import type { CodigoDaTabela, NomeTabela, VersaoDasTabelas } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { Paginacao } from "../ui/paginacao";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";

import { AvisoDoGratuito, Desatualizadas, link, nomes } from "./tabelas-comum";

// ---- T1 Consulta de tabelas --------------------------------------------------------------------

export const IndiceDeTabelas = ({
  tabelas,
  vigente,
  estado,
}: {
  tabelas: { id: NomeTabela; nome: string; descricao: string; total: number }[];
  vigente: VersaoDasTabelas;
  estado: string;
}) => {
  const colunas: Coluna<(typeof tabelas)[number]>[] = [
    {
      id: "tabela",
      titulo: "Tabela",
      celula: (t) => (
        <Link href={`/tabelas/${t.id}`} className={link}>
          {t.nome}
        </Link>
      ),
    },
    { id: "descricao", titulo: "O que traz", celula: (t) => t.descricao },
    { id: "total", titulo: "Códigos", tipo: "numero", celula: (t) => t.total },
  ];
  return (
    <div className="flex flex-col gap-4">
      {estado === "desatualizadas" && <Desatualizadas versao={vigente} />}
      {estado === "limite" && <AvisoDoGratuito />}
      <BlocoRastreabilidade
        versao={vigente}
        extras={[
          { rotulo: "Situação", valor: "Vigente" },
          {
            rotulo: "Última sincronização",
            valor: (
              <span className="texto-codigo">
                {estado === "desatualizadas" ? "12/11/2026" : "19/11/2026"}
              </span>
            ),
          },
        ]}
      />
      <p className="texto-corpo">
        <Link href="/tabelas/versoes" className={link}>
          Versões das tabelas
        </Link>
        , com o que mudou entre elas.
      </p>
      <TabelaDensa
        rotulo="Tabelas oficiais"
        colunas={colunas}
        linhas={
          estado === "completo" || estado === "limite" || estado === "desatualizadas" ? tabelas : []
        }
        idDa={(t) => t.id}
        rotuloDaLinha={(t) => t.nome}
        alturaMaxima="max-h-none"
        regiao={
          estado === "completo" ||
          estado === "limite" ||
          estado === "desatualizadas" ? undefined : (
            <RegiaoComEstados
              estado={estado}
              carregando={{ titulo: "Carregando as tabelas", linhas: 6 }}
              vazio={{
                titulo: "As tabelas ainda não foram carregadas",
                descricao:
                  "A carga inicial das tabelas oficiais ainda não terminou. Volte em alguns minutos.",
                acao: { rotulo: "Verificar de novo", href: "/tabelas" },
              }}
              erro={{
                titulo: "Não foi possível carregar as tabelas",
                descricao: "O servidor não respondeu. Nada foi alterado.",
                acao: { rotulo: "Tentar de novo", href: "/tabelas" },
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

// ---- T2 Tabela ---------------------------------------------------------------------------------

export const ConsultaDeTabela = ({
  tabela,
  pagina,
  versao,
  versoes,
  params,
  estado,
  foraDoIntervalo,
  intervalo,
}: {
  tabela: NomeTabela;
  pagina: { linhas: CodigoDaTabela[]; total: number; pagina: number; paginas: number };
  versao: VersaoDasTabelas;
  versoes: VersaoDasTabelas[];
  params: Params;
  estado: string;
  foraDoIntervalo?: string;
  intervalo: { de: string; ate: string };
}) => {
  const router = useRouter();
  const base = `/tabelas/${tabela}`;
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const [data, setData] = useState("");
  const gratuito = estado === "limite";
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : pagina.total === 0
        ? "vazio-filtro"
        : "completo";
  const colunas: Coluna<CodigoDaTabela>[] = [
    {
      id: "codigo",
      titulo: "Código",
      tipo: "codigo",
      celula: (c) => (
        <Link
          href={montarUrl(`${base}/${encodeURIComponent(c.codigo)}`, {}, { versao: versao.id })}
          className={link}
        >
          {c.codigo}
        </Link>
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
      {estado === "desatualizadas" && <Desatualizadas versao={versao} />}
      {gratuito && <AvisoDoGratuito />}
      <div className="flex flex-wrap items-end gap-3">
        <p className="flex flex-col gap-1">
          <span className="texto-rotulo">Versão das tabelas consultada</span>
          <SeloVersaoTabelas versao={versao} desatualizada={estado === "desatualizadas"} />
        </p>
        <Campo rotulo="Trocar de Versão">
          {(p) => (
            <Select
              {...p}
              value={versao.id}
              disabled={gratuito}
              onValueChange={(v) =>
                router.replace(
                  montarUrl(base, params, { versao: v, em: undefined, pagina: undefined }),
                )
              }
              opcoes={versoes.map((v) => ({
                valor: v.id,
                rotulo: `${v.id}, ${v.data}${v.vigente ? ", vigente" : ""}`,
              }))}
            />
          )}
        </Campo>
        <form
          noValidate
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (data)
              router.replace(
                montarUrl(base, params, { em: data, versao: undefined, pagina: undefined }),
              );
          }}
        >
          <Campo rotulo="Consultar como era em" ajuda="Resolve para a Versão vigente na data.">
            {(p) => (
              <CampoTexto
                {...p}
                type="date"
                disabled={gratuito}
                className="texto-codigo"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            )}
          </Campo>
          <Botao variante="secundario" type="submit" disabled={gratuito || !data}>
            Consultar
          </Botao>
        </form>
      </div>
      {foraDoIntervalo && (
        <Aviso tom="erro" titulo={`Não há Versão das tabelas em ${formatarData(foraDoIntervalo)}`}>
          As Versões guardadas vão de {formatarData(intervalo.de)} a {formatarData(intervalo.ate)}.
          Escolha uma data nesse intervalo.
        </Aviso>
      )}
      <div className="max-w-md">
        <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="Código ou descrição" />
      </div>
      <TabelaDensa
        rotulo={`Códigos de ${nomes[tabela]}`}
        colunas={colunas}
        linhas={regiao === "completo" ? pagina.linhas : []}
        idDa={(c) => c.codigo}
        rotuloDaLinha={(c) => c.codigo}
        aoAbrir={(c) =>
          router.push(
            montarUrl(`${base}/${encodeURIComponent(c.codigo)}`, {}, { versao: versao.id }),
          )
        }
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              carregando={{ titulo: "Carregando os códigos", linhas: 6 }}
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
              erro={{
                titulo: "Não foi possível carregar os códigos",
                descricao: "O servidor não respondeu. Nada foi alterado.",
                acao: { rotulo: "Tentar de novo", href: base },
              }}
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
