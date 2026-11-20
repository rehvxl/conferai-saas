"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData, formatarMoeda, formatarPercentual } from "../../dominio/formatar";
import type {
  AtividadeDoSimples,
  ClassificacaoConsultada,
  EntradaDaSimulacao,
  ResultadoDaSimulacao,
} from "../../dominio/simples";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { VersaoListada } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { Definicoes } from "../ui/definicoes";
import { IconeARevisar } from "../ui/icones";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";
import {
  AvisoForaDoIntervalo,
  ConsultaPorData,
  Desatualizadas,
  Secao,
  semEstado,
} from "./tabelas-comum";

const base = "/tabelas/simples-nacional";

// O aviso de cobertura parcial (93): vem antes de qualquer número, com o que não é coberto dito por
// extenso. "Diz o que não sabe" é o princípio 4 do PRODUCT.md; a Simulação do Simples Nacional nunca
// mostra um valor limpo que esconda o PGDAS-D. O texto de `aviso` é o da API (`pgdasD.aviso`).
export const AvisoSimplesNacional = ({ aviso }: { aviso: string }) => (
  <Aviso
    tom="aviso"
    titulo="Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta"
    className="max-w-xl"
  >
    {aviso} Não use estes números como o valor devido.
  </Aviso>
);

const NaoCoberto = ({ children }: { children: string }) => (
  <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
    <IconeARevisar width={14} height={14} />
    {children}
  </span>
);

const um = (p: Params[string]) => (Array.isArray(p) ? p[0] : p) ?? "";

export type ClassificacaoDaTela = { codigo: string; consultada: ClassificacaoConsultada | null };
export type SimulacaoDaTela = {
  entrada: EntradaDaSimulacao;
  resultado: ResultadoDaSimulacao;
  data: string;
};

export const ConsultaSimplesNacional = ({
  atividades,
  versao,
  params,
  data,
  aviso,
  sincronizacao,
  foraDoIntervalo,
  intervalo,
  classificacao,
  simulacao,
}: {
  atividades: AtividadeDoSimples[];
  versao: VersaoListada;
  params: Params;
  data: string;
  aviso: string;
  sincronizacao: Sincronizacao;
  foraDoIntervalo?: string;
  intervalo: { de: string; ate: string };
  classificacao?: ClassificacaoDaTela;
  simulacao?: SimulacaoDaTela;
}) => (
  <div className="flex flex-col gap-6">
    <AvisoSimplesNacional aviso={aviso} />
    {sincronizacao.desatualizada && <Desatualizadas versao={versao} desde={sincronizacao.desde} />}
    <div className="flex flex-wrap items-end gap-3">
      <p className="flex flex-col gap-1">
        <span className="texto-rotulo">Versão das tabelas consultada</span>
        <SeloVersaoTabelas versao={versao} desatualizada={sincronizacao.desatualizada} />
      </p>
      <p className="flex flex-col gap-1">
        <span className="texto-rotulo">Vigência consultada em</span>
        <span className="texto-codigo">{formatarData(data)}</span>
      </p>
      <ConsultaPorData base={base} params={params} />
    </div>
    {foraDoIntervalo && <AvisoForaDoIntervalo data={foraDoIntervalo} intervalo={intervalo} />}
    <TabelaDeAtividades atividades={atividades} params={params} />
    <ClassificacaoNaData params={params} classificacao={classificacao} versao={versao} />
    <SimulacaoDeExemplo
      atividades={atividades}
      params={params}
      versao={versao}
      simulacao={simulacao}
    />
  </div>
);

const TabelaDeAtividades = ({
  atividades,
  params,
}: {
  atividades: AtividadeDoSimples[];
  params: Params;
}) => {
  const router = useRouter();
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const anexoAtual = um(params.anexo);
  const filtrada = Boolean(um(params.q) || anexoAtual);
  const colunas: Coluna<AtividadeDoSimples>[] = [
    { id: "codigo", titulo: "Atividade (cAtivSN)", tipo: "codigo", celula: (a) => a.codigo },
    { id: "descricao", titulo: "Descrição", celula: (a) => a.descricao },
    {
      id: "anexo",
      titulo: "Anexo do Simples Nacional",
      celula: (a) => (a.anexo === null ? "Sem anexo" : `Anexo ${a.anexo}`),
    },
    {
      id: "fatorr",
      titulo: "Fator r",
      celula: (a) => (a.sujeitaFatorR ? "Sujeita" : "Não se aplica"),
    },
    {
      id: "documentos",
      titulo: "Documentos (tpDoc)",
      tipo: "codigo",
      celula: (a) => a.documentos.join(", ") || "Nenhum",
    },
  ];
  return (
    <Secao titulo="Atividades do Simples Nacional">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 max-w-md flex-1 basis-64">
          <CampoBuscaTabela
            value={busca}
            onChange={setBusca}
            placeholder="Código ou descrição da Atividade"
          />
        </div>
        <Campo rotulo="Anexo">
          {(p) => (
            <Select
              {...p}
              value={anexoAtual || "todos"}
              onValueChange={(v) =>
                router.replace(montarUrl(base, params, { anexo: v === "todos" ? undefined : v }))
              }
              opcoes={[
                { valor: "todos", rotulo: "Todos os anexos" },
                ...["I", "II", "III", "IV", "V"].map((a) => ({ valor: a, rotulo: `Anexo ${a}` })),
              ]}
            />
          )}
        </Campo>
      </div>
      <TabelaDensa
        rotulo="Atividades do Simples Nacional"
        colunas={colunas}
        linhas={atividades}
        idDa={(a) => a.codigo}
        rotuloDaLinha={(a) => a.codigo}
        alturaMaxima="max-h-none"
        regiao={
          atividades.length > 0 ? undefined : (
            <RegiaoComEstados
              estado={filtrada ? "vazio-filtro" : "vazio"}
              vazio={{
                titulo: "Nenhuma Atividade vigente nesta data",
                descricao: "Escolha outra data de vigência acima.",
                acao: { rotulo: "Ver a data de hoje", href: base },
              }}
              vazioDeFiltro={{
                titulo: "Nenhuma Atividade encontrada",
                descricao: "Confira o código ou procure por outra parte da descrição.",
                acao: {
                  rotulo: "Limpar os filtros",
                  href: montarUrl(base, params, { q: undefined, anexo: undefined }),
                },
              }}
              erro={semEstado}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
    </Secao>
  );
};

const ClassificacaoNaData = ({
  params,
  classificacao,
  versao,
}: {
  params: Params;
  classificacao?: ClassificacaoDaTela;
  versao: VersaoListada;
}) => {
  const router = useRouter();
  const [codigo, setCodigo] = useState(um(params.classificacao));
  const c = classificacao?.consultada?.classificacao;
  const receita = c?.tipoReceitaBruta;
  return (
    <Secao titulo="Classificação na data">
      <form
        noValidate
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          router.replace(montarUrl(base, params, { classificacao: codigo.trim() || undefined }));
        }}
      >
        <Campo
          rotulo="cClassTrib"
          ajuda="Mostra o efeito da Classificação na receita bruta do Simples Nacional, na data consultada."
        >
          {(p) => (
            <CampoTexto
              {...p}
              inputMode="numeric"
              maxLength={6}
              className="texto-codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          )}
        </Campo>
        <Botao variante="secundario" type="submit" disabled={!codigo.trim()}>
          Consultar Classificação
        </Botao>
      </form>
      {classificacao && !c && (
        <Aviso
          tom="erro"
          titulo={`A Classificação ${classificacao.codigo} não está vigente nesta data`}
        >
          O código não existe no grupo da CBS ou ainda não valia (ou já deixou de valer) na data
          consultada.
        </Aviso>
      )}
      {c && (
        <>
          <Definicoes
            className="max-w-xl"
            itens={[
              { rotulo: "Classificação", valor: <span className="texto-codigo">{c.codigo}</span> },
              {
                rotulo: "Efeito na receita bruta (tpRBSN)",
                valor: receita ? (
                  <>
                    <span className="texto-codigo">{receita.codigo}</span>, {receita.descricao}
                  </>
                ) : (
                  <NaoCoberto>Sem parametrização na data</NaoCoberto>
                ),
              },
              ...(receita
                ? [
                    {
                      rotulo: "Compõe a receita bruta",
                      valor: receita.compoeReceita ? "Sim" : "Não",
                    },
                    {
                      rotulo: "Fração da receita tributada",
                      valor: <span className="texto-numero">{receita.fatorReceita}</span>,
                    },
                  ]
                : []),
              {
                rotulo: "Admitida na NF-e",
                valor: c.admissivelNoDocumento ? "Sim" : "Não",
              },
              {
                rotulo: "Tratamento",
                valor: c.naoImplementada ? (
                  <NaoCoberto>Ainda não implementado na calculadora</NaoCoberto>
                ) : (
                  "Implementado"
                ),
              },
            ]}
          />
          <BlocoRastreabilidade
            versao={versao}
            extras={[
              {
                rotulo: "Vigência consultada",
                valor: (
                  <span className="texto-codigo">
                    {formatarData(classificacao?.consultada?.data ?? "")}
                  </span>
                ),
              },
            ]}
          />
        </>
      )}
    </Secao>
  );
};

const SimulacaoDeExemplo = ({
  atividades,
  params,
  versao,
  simulacao,
}: {
  atividades: AtividadeDoSimples[];
  params: Params;
  versao: VersaoListada;
  simulacao?: SimulacaoDaTela;
}) => {
  const router = useRouter();
  const [atividade, setAtividade] = useState(um(params.atividade) || (atividades[0]?.codigo ?? ""));
  const [cClassTrib, setCClassTrib] = useState(um(params.cclasstrib) || "000001");
  const [valor, setValor] = useState(um(params.valor) || "1000,00");
  const [pCbs, setPCbs] = useState(um(params.pcbs));
  const [pIbs, setPIbs] = useState(um(params.pibs));
  const completo = Boolean(
    atividade && cClassTrib.trim() && valor.trim() && pCbs.trim() && pIbs.trim(),
  );
  return (
    <Secao titulo="Simulação de exemplo">
      <form
        noValidate
        className="flex max-w-xl flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (completo)
            router.replace(
              montarUrl(base, params, {
                atividade,
                cclasstrib: cClassTrib.trim(),
                valor: valor.trim(),
                pcbs: pCbs.trim(),
                pibs: pIbs.trim(),
              }),
            );
        }}
      >
        <Campo rotulo="Atividade" ajuda="Operação de exemplo: NF-e de um Item, na data consultada.">
          {(p) => (
            <Select
              {...p}
              value={atividade}
              onValueChange={setAtividade}
              placeholder="Escolha a Atividade"
              opcoes={atividades.map((a) => ({
                valor: a.codigo,
                rotulo: `${a.codigo}, ${a.descricao}`,
              }))}
            />
          )}
        </Campo>
        <Campo rotulo="Classificação (cClassTrib)">
          {(p) => (
            <CampoTexto
              {...p}
              inputMode="numeric"
              maxLength={6}
              className="texto-codigo"
              value={cClassTrib}
              onChange={(e) => setCClassTrib(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="Base de cálculo (R$)">
          {(p) => (
            <CampoTexto
              {...p}
              inputMode="decimal"
              className="texto-numero"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          )}
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo
            rotulo="Alíquota efetiva de CBS (%)"
            ajuda="A do PGDAS-D da empresa. O Conferai não a calcula."
          >
            {(p) => (
              <CampoTexto
                {...p}
                inputMode="decimal"
                className="texto-numero"
                value={pCbs}
                onChange={(e) => setPCbs(e.target.value)}
              />
            )}
          </Campo>
          <Campo
            rotulo="Alíquota efetiva de IBS (%)"
            ajuda="A do PGDAS-D da empresa. O Conferai não a calcula."
          >
            {(p) => (
              <CampoTexto
                {...p}
                inputMode="decimal"
                className="texto-numero"
                value={pIbs}
                onChange={(e) => setPIbs(e.target.value)}
              />
            )}
          </Campo>
        </div>
        <div>
          <Botao type="submit" disabled={!completo}>
            Simular
          </Botao>
        </div>
      </form>
      {simulacao && <ResultadoDaSimulacaoNaTela simulacao={simulacao} versao={versao} />}
    </Secao>
  );
};

const ResultadoDaSimulacaoNaTela = ({
  simulacao,
  versao,
}: {
  simulacao: SimulacaoDaTela;
  versao: VersaoListada;
}) => {
  const { entrada, resultado, data } = simulacao;
  const extras = [
    {
      rotulo: "Data da operação",
      valor: <span className="texto-codigo">{formatarData(data)}</span>,
    },
    {
      rotulo: "Atividade",
      valor: <span className="texto-codigo">{entrada.atividade.codigo}</span>,
    },
    {
      rotulo: "Classificação aplicada",
      valor: <span className="texto-codigo">{entrada.classificacao}</span>,
    },
  ];
  if (resultado.recusada) {
    return (
      <div className="flex max-w-xl flex-col gap-3">
        <Aviso tom="erro" titulo="A Simulação não foi feita">
          Confira os dados informados. Nada foi calculado.
        </Aviso>
        <ul className="texto-tabela flex flex-col gap-1">
          {resultado.erros.map((e) => (
            <li key={`${e.codigo}${e.caminho}`}>
              <span className="texto-codigo">{e.codigo}</span>, {e.detalhe}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const objeto = resultado.resultado.objetos[0];
  const tributos = objeto?.estadoItem === "CALCULADO" ? objeto.tribCalc : undefined;
  if (!objeto || !tributos) {
    return (
      <div className="flex max-w-xl flex-col gap-3">
        <Aviso tom="aviso" titulo="O Item não foi calculado">
          {objeto?.motivoEstado?.descricao ?? "A calculadora não devolveu valores para este Item."}
        </Aviso>
        {objeto?.erros && (
          <ul className="texto-tabela flex flex-col gap-1">
            {objeto.erros.map((e) => (
              <li key={`${e.code}${e.pointer}`}>
                <span className="texto-codigo">{e.code}</span>, {e.detail}
              </li>
            ))}
          </ul>
        )}
        <BlocoRastreabilidade versao={versao} extras={extras} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <Definicoes
        className="max-w-xl"
        itens={[
          {
            rotulo: "Base de cálculo",
            valor: <span className="texto-numero">{formatarMoeda(tributos.vBC ?? "0")}</span>,
          },
          {
            rotulo: "CBS devida",
            valor: <span className="texto-numero">{formatarMoeda(tributos.vCBSSN ?? "0")}</span>,
          },
          {
            rotulo: "IBS devido",
            valor: <span className="texto-numero">{formatarMoeda(tributos.vIBSSN ?? "0")}</span>,
          },
          {
            rotulo: "CBS e IBS no Item",
            valor: <span className="texto-numero">{formatarMoeda(tributos.totalItem ?? "0")}</span>,
          },
          {
            rotulo: "Alíquotas informadas",
            valor: (
              <span className="texto-numero">
                CBS {formatarPercentual(tributos.pCBSSN ?? "0")}, IBS{" "}
                {formatarPercentual(tributos.pIBSSN ?? "0")}
              </span>
            ),
          },
          { rotulo: "Alíquota efetiva do PGDAS-D", valor: <NaoCoberto>Não coberto</NaoCoberto> },
          {
            rotulo: "Valor devido no Simples Nacional",
            valor: <NaoCoberto>Não calculado</NaoCoberto>,
          },
        ]}
      />
      {tributos.memoriaCalculo && (
        <details className="texto-tabela max-w-xl">
          <summary className="texto-rotulo cursor-pointer">Memória de cálculo</summary>
          <p className="mt-2">{tributos.memoriaCalculo.cbs}</p>
          {tributos.memoriaCalculo.ibs && <p className="mt-2">{tributos.memoriaCalculo.ibs}</p>}
        </details>
      )}
      <BlocoRastreabilidade versao={versao} extras={extras} />
    </div>
  );
};
