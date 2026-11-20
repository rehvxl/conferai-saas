"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { VersaoDasTabelas } from "../../dominio/tipos";
import type { AtividadeDoSimples } from "../../dominio/tipos-onda4";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { LinkBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { IconeARevisar } from "../ui/icones";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";
import { AvisoDoGratuito, Desatualizadas, link, Secao } from "./tabelas-comum";

// O aviso de cobertura parcial (93): vem antes de qualquer número, com o que não é coberto dito por
// extenso. "Diz o que não sabe" é o princípio 4 do PRODUCT.md; a Simulação do Simples Nacional nunca
// mostra um valor limpo que esconda o PGDAS-D.
export const AvisoSimplesNacional = () => (
  <Aviso
    tom="aviso"
    titulo="Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta"
    className="max-w-xl"
  >
    Aqui você consulta as atividades e a Classificação aplicáveis em cada data, e simula CBS e IBS
    pelas alíquotas publicadas. O valor que a empresa recolhe no Simples Nacional depende da
    alíquota efetiva do PGDAS-D, que o Conferai ainda não calcula. Não use estes números como o
    valor devido.
  </Aviso>
);

export const ConsultaSimplesNacional = ({
  atividades,
  anexos,
  versao,
  params,
  estado,
  foraDoIntervalo,
  intervalo,
}: {
  atividades: AtividadeDoSimples[];
  anexos: string[];
  versao: VersaoDasTabelas;
  params: Params;
  estado: string;
  foraDoIntervalo?: string;
  intervalo: { de: string; ate: string };
}) => {
  const router = useRouter();
  const base = "/tabelas/simples-nacional";
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const [data, setData] = useState("");
  const [escolhida, setEscolhida] = useState(atividades[0]?.cnae ?? "");
  const gratuito = estado === "limite";
  const anexoAtual = (Array.isArray(params.anexo) ? params.anexo[0] : params.anexo) ?? "";
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : atividades.length === 0
        ? "vazio-filtro"
        : "completo";
  const exemplo = atividades.find((a) => a.cnae === escolhida) ?? atividades[0];
  const colunas: Coluna<AtividadeDoSimples>[] = [
    { id: "cnae", titulo: "CNAE", tipo: "codigo", celula: (a) => a.cnae },
    { id: "atividade", titulo: "Atividade", celula: (a) => a.atividade },
    { id: "anexo", titulo: "Anexo do Simples Nacional", celula: (a) => a.anexo },
    {
      id: "cclasstrib",
      titulo: "Classificação aplicável",
      tipo: "codigo",
      celula: (a) => (
        <Link
          href={montarUrl(`/tabelas/cclasstrib/${a.cClassTrib}`, {}, { versao: versao.id })}
          className={link}
        >
          {a.cClassTrib}
        </Link>
      ),
    },
    { id: "base", titulo: "Base legal", celula: (a) => <LinkBaseLegal {...a.baseLegal} /> },
    {
      id: "desde",
      titulo: "Vigente desde",
      tipo: "codigo",
      celula: (a) => formatarData(a.vigenteDesde),
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      <AvisoSimplesNacional />
      {estado === "desatualizadas" && <Desatualizadas versao={versao} />}
      {gratuito && <AvisoDoGratuito />}
      <div className="flex flex-wrap items-end gap-3">
        <p className="flex flex-col gap-1">
          <span className="texto-rotulo">Versão das tabelas consultada</span>
          <SeloVersaoTabelas versao={versao} desatualizada={estado === "desatualizadas"} />
        </p>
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
      <Secao titulo="Atividades e Classificação aplicável">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 max-w-md flex-1 basis-64">
            <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="CNAE ou atividade" />
          </div>
          <Campo rotulo="Anexo">
            {(p) => (
              <Select
                {...p}
                value={anexoAtual || "todos"}
                onValueChange={(v) =>
                  router.replace(
                    montarUrl(base, params, {
                      anexo: v === "todos" ? undefined : v,
                      pagina: undefined,
                    }),
                  )
                }
                opcoes={[
                  { valor: "todos", rotulo: "Todos os anexos" },
                  ...anexos.map((a) => ({ valor: a, rotulo: a })),
                ]}
              />
            )}
          </Campo>
        </div>
        <TabelaDensa
          rotulo="Atividades do Simples Nacional"
          colunas={colunas}
          linhas={regiao === "completo" ? atividades : []}
          idDa={(a) => a.cnae}
          rotuloDaLinha={(a) => a.cnae}
          alturaMaxima="max-h-none"
          regiao={
            regiao === "completo" ? undefined : (
              <RegiaoComEstados
                estado={regiao}
                carregando={{ titulo: "Carregando as atividades", linhas: 6 }}
                vazio={{
                  titulo: "Nenhuma atividade nesta Versão",
                  descricao: "Escolha outra data ou volte à Versão vigente.",
                  acao: { rotulo: "Ver a Versão vigente", href: base },
                }}
                vazioDeFiltro={{
                  titulo: "Nenhuma atividade encontrada",
                  descricao: "Confira o CNAE ou procure por outra parte da descrição.",
                  acao: { rotulo: "Limpar os filtros", href: base },
                }}
                erro={{
                  titulo: "Não foi possível carregar as atividades",
                  descricao: "O servidor não respondeu. Nada foi alterado.",
                  acao: { rotulo: "Tentar de novo", href: base },
                }}
              >
                {null}
              </RegiaoComEstados>
            )
          }
        />
      </Secao>

      {exemplo && regiao === "completo" && (
        <Secao titulo="Simulação de exemplo">
          <div className="max-w-xl">
            <Campo
              rotulo="Atividade"
              ajuda="Operação de exemplo de R$ 1.000,00, na Versão consultada."
            >
              {(p) => (
                <Select
                  {...p}
                  value={exemplo.cnae}
                  onValueChange={setEscolhida}
                  opcoes={atividades.map((a) => ({
                    valor: a.cnae,
                    rotulo: `${a.cnae}, ${a.atividade}`,
                  }))}
                />
              )}
            </Campo>
          </div>
          <Definicoes
            className="max-w-xl"
            itens={[
              {
                rotulo: "CBS",
                valor: <span className="texto-numero">{formatarMoeda(exemplo.exemplo.cbs)}</span>,
              },
              {
                rotulo: "IBS",
                valor: <span className="texto-numero">{formatarMoeda(exemplo.exemplo.ibs)}</span>,
              },
              {
                rotulo: "Alíquota efetiva do PGDAS-D",
                valor: (
                  <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
                    <IconeARevisar width={14} height={14} />
                    Não coberto
                  </span>
                ),
              },
              {
                rotulo: "Valor devido no Simples Nacional",
                valor: (
                  <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
                    <IconeARevisar width={14} height={14} />
                    Não calculado
                  </span>
                ),
              },
            ]}
          />
          <BlocoRastreabilidade
            versao={versao}
            baseLegal={exemplo.baseLegal}
            extras={[
              {
                rotulo: "Classificação aplicada",
                valor: <span className="texto-codigo">{exemplo.cClassTrib}</span>,
              },
            ]}
          />
        </Secao>
      )}
    </div>
  );
};
