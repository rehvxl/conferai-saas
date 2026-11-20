"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Resposta } from "../../app/(painel)/simulacao/acoes";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { CargaAtual, EmpresaAtendida, Simulacao, VersaoTabelas } from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { LinkBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { MemoriaCalculo } from "../ui/memoria-calculo";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { SeloEstado } from "../ui/selo-estado";
import { versaoPorExtenso } from "../ui/selo-versao-tabelas";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import {
  AvisoDeDependencia,
  AvisosDoContexto,
  dependeDeSugerida,
  estadoVisual,
  exportacaoIndisponivel,
  formatarDecimalSeNumero,
  link,
  Secao,
  somar,
} from "./simulacao-comum";
import { TransicaoDaSimulacao } from "./transicao-simulacao";

// ---- Resultado (S4 e, inline, S3) --------------------------------------------------------------

const classificacoesUsadas = (s: Simulacao) => {
  const c = (e: string | null) => s.itens.filter((i) => i.estado === e).length;
  return [
    c("confirmada") && `${c("confirmada")} confirmada${c("confirmada") > 1 ? "s" : ""}`,
    c("sugerida") + c("a-revisar") &&
      `${c("sugerida") + c("a-revisar")} sugerida${c("sugerida") + c("a-revisar") > 1 ? "s" : ""}`,
    c(null) && `${c(null)} informada${c(null) > 1 ? "s" : ""} à mão`,
  ]
    .filter(Boolean)
    .join(", ");
};

export const ResultadoDaSimulacao = ({
  simulacao,
  empresa,
  versaoVigente,
  visao: visaoPedida,
  estado,
  empresas,
  hrefBase,
  cargaAtual,
  integrado = false,
  sincronizacao,
  aoSalvar,
}: {
  simulacao: Simulacao;
  empresa?: EmpresaAtendida;
  versaoVigente: VersaoTabelas;
  visao: "resultado" | "memoria" | "transicao";
  estado: string;
  // Só na Simulação avulsa: Empresas para "Salvar na Empresa atendida".
  empresas?: EmpresaAtendida[];
  hrefBase: string;
  // Carga atual que o contador informou na Simulação (R1); sem ela não há o "antes".
  cargaAtual?: CargaAtual;
  // Com a API: a exportação ainda não existe e a aba Transição (onda 2) não tem dados reais.
  integrado?: boolean;
  sincronizacao?: Sincronizacao;
  // Salvar a Simulação avulsa numa Empresa atendida; sem ela (protótipo) só leva à Simulação de exemplo.
  aoSalvar?: (empresaId: string) => Promise<Resposta<{ id: string }>>;
}) => {
  const router = useRouter();
  const visao = integrado && visaoPedida === "transicao" ? "resultado" : visaoPedida;
  const [menuAberto, setMenuAberto] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [empresaId, setEmpresaId] = useState(empresas?.find((e) => !e.arquivada)?.id ?? "");
  const [salvando, setSalvando] = useState(false);
  const [erroAoSalvar, setErroAoSalvar] = useState<string>();
  const avulsa = !empresa;
  const desatualizada = simulacao.versao.id !== versaoVigente.id;
  const sugeridas = dependeDeSugerida(simulacao);
  const [cargaEditada, setCargaEditada] = useState(cargaAtual);
  const aoMudarCarga = useCallback((c: CargaAtual | undefined) => setCargaEditada(c), []);
  const hrefRelatorio = `${hrefBase}/relatorio${
    cargaEditada ? `?federal=${cargaEditada.federal}&subnacional=${cargaEditada.subnacional}` : ""
  }`;
  useAtalho("e", () => setMenuAberto(true), { shift: true });
  // Aba Transição só com dados reais da onda 2; com a API ela ainda não existe.
  const comTransicao = !integrado;

  const salvar = async () => {
    if (!aoSalvar) return router.push(`/empresas/${empresaId}/simulacoes/s_0005`);
    setSalvando(true);
    setErroAoSalvar(undefined);
    try {
      const r = await aoSalvar(empresaId);
      if (r.ok) return router.push(`/empresas/${empresaId}/simulacoes/${r.id}`);
      setErroAoSalvar(r.erro);
    } catch {
      setErroAoSalvar("Não foi possível salvar a Simulação. Nada foi alterado.");
    }
    setSalvando(false);
  };

  // O índice distingue Itens iguais (a mesma descrição ou o mesmo código digitado duas vezes).
  const linhas = simulacao.itens.map((item, n) => ({ ...item, n }));
  const colunas: Coluna<(typeof linhas)[number]>[] = [
    { id: "item", titulo: "Item", celula: (i) => i.descricao },
    {
      id: "estado",
      titulo: "Estado da Classificação",
      celula: (i) =>
        i.estado ? (
          <SeloEstado estado={estadoVisual(i.estado)} />
        ) : (
          <span className="texto-legenda text-grafite">Informada à mão</span>
        ),
    },
    { id: "cclasstrib", titulo: "cClassTrib", tipo: "codigo", celula: (i) => i.cClassTrib },
    {
      id: "base",
      titulo: "Base legal",
      celula: (i) =>
        i.baseLegal ? (
          <LinkBaseLegal {...i.baseLegal} />
        ) : (
          <span className="texto-legenda text-grafite">Não consta do catálogo</span>
        ),
    },
    { id: "cbs", titulo: "CBS", tipo: "numero", celula: (i) => formatarMoeda(i.cbs) },
    { id: "ibs", titulo: "IBS", tipo: "numero", celula: (i) => formatarMoeda(i.ibs) },
    { id: "is", titulo: "Imposto Seletivo", tipo: "numero", celula: (i) => formatarMoeda(i.is) },
  ];

  return (
    <RegiaoComEstados
      estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
      carregando={{ titulo: "Calculando a Simulação", linhas: 5 }}
      erro={{
        titulo: "Não foi possível simular",
        descricao: "O motor não respondeu. Os dados enviados foram mantidos.",
        acao: { rotulo: "Tentar de novo", href: hrefBase },
      }}
      vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="texto-titulo-pagina">
              {simulacao.numero ? `Simulação ${simulacao.numero}` : "Resultado da Simulação avulsa"}
            </h1>
            <p className="texto-corpo text-grafite">
              {empresa ? empresa.razaoSocial : "Simulação avulsa, sem Empresa atendida"}, operação
              em <span className="texto-codigo">{formatarData(simulacao.dataOperacao)}</span>,{" "}
              {simulacao.municipio}, {simulacao.uf}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {desatualizada && empresa && (
              <Botao asChild variante="primario">
                <Link href={`${hrefBase}/comparar`}>Refazer com a Versão atual</Link>
              </Botao>
            )}
            <MenuSuspenso
              rotulo="Exportar"
              alinhar="end"
              atalhoDoGatilho="Shift+E"
              aberto={menuAberto}
              aoMudarAberto={setMenuAberto}
              gatilho={
                <>
                  Exportar <Tecla>Shift E</Tecla>
                </>
              }
              itens={
                integrado
                  ? avulsa
                    ? exportacaoIndisponivel("salve a Simulação para exportar")
                    : [
                        ["PDF, com o bloco de rastreabilidade em cada página", "pdf"],
                        ["Planilha, com a memória de cálculo", "xlsx"],
                        ["CSV, com as colunas da tela", "csv"],
                      ].map(([rotulo, formato]) => ({
                        rotulo: rotulo as string,
                        aoEscolher: () => window.location.assign(`${hrefBase}/exportar/${formato}`),
                      }))
                  : [
                      {
                        rotulo:
                          visao === "transicao"
                            ? "PDF da transição, com o nome do escritório e o CRC"
                            : "PDF, com o bloco de rastreabilidade em cada página",
                        aoEscolher: () =>
                          visao === "transicao"
                            ? router.push(hrefRelatorio)
                            : setMensagem(
                                "PDF gerado com o nome do escritório, o CRC, a base legal e a Versão das tabelas em cada página.",
                              ),
                      },
                      {
                        rotulo: "Planilha, com a memória de cálculo",
                        aoEscolher: () =>
                          setMensagem(
                            "Planilha gerada com o resultado, a memória de cálculo e o bloco de rastreabilidade.",
                          ),
                      },
                    ]
              }
            />
          </div>
        </div>

        {mensagem && (
          <Aviso
            tom="sucesso"
            titulo={mensagem}
            acao={
              <Botao variante="fantasma" onClick={() => setMensagem(null)}>
                Dispensar
              </Botao>
            }
          />
        )}
        <AvisosDoContexto
          estado={estado}
          sincronizacao={sincronizacao}
          versao={simulacao.versao}
          comLimite={false}
        />
        {desatualizada && (
          <Aviso
            tom="aviso"
            titulo={`Esta Simulação usou a ${versaoPorExtenso(simulacao.versao)}; a vigente é a ${versaoPorExtenso(versaoVigente)}`}
            acao={
              empresa && (
                <Botao asChild variante="secundario">
                  <Link href={`${hrefBase}/comparar`}>Refazer e comparar</Link>
                </Botao>
              )
            }
          >
            O resultado abaixo continua válido para a Versão em que foi calculado.
          </Aviso>
        )}
        {simulacao.originalId && empresa && (
          <Aviso
            tom="info"
            titulo="Esta Simulação refaz outra, calculada com uma Versão das tabelas anterior"
            acao={
              <Botao asChild variante="secundario">
                <Link
                  href={`/empresas/${empresa.id}/simulacoes/${simulacao.originalId}/comparar?refeita=${simulacao.id}`}
                >
                  Ver a comparação
                </Link>
              </Botao>
            }
          >
            A original continua guardada, sem alteração.
          </Aviso>
        )}
        {avulsa && (
          <Aviso tom="info" titulo="Esta Simulação não está salva">
            Salve numa Empresa atendida para consultar depois.{" "}
            {integrado
              ? "Esta Simulação já consumiu uma do limite do mês, e salvar consome mais uma."
              : "Esta Simulação já consumiu uma do limite do mês."}
          </Aviso>
        )}

        {/* Rastreabilidade na primeira dobra (6.7) */}
        <BlocoRastreabilidade
          versao={simulacao.versao}
          extras={[
            {
              rotulo: "Data da operação",
              valor: <span className="texto-codigo">{formatarData(simulacao.dataOperacao)}</span>,
            },
            { rotulo: "Classificações usadas", valor: classificacoesUsadas(simulacao) },
            { rotulo: "Base legal", valor: "Por Item, na tabela do resultado" },
            ...(visao === "transicao"
              ? [
                  {
                    rotulo: "Cronograma",
                    valor: `Da Versão ${simulacao.versao.id}, de 2026 a 2033`,
                  },
                ]
              : []),
          ]}
        />
        {sugeridas.length > 0 && <AvisoDeDependencia itens={sugeridas} />}

        {!avulsa && (
          <NavegacaoAbas
            rotulo="Visões da Simulação"
            abas={[
              { href: hrefBase, rotulo: "Resultado", atual: visao === "resultado" },
              {
                href: `${hrefBase}?visao=memoria`,
                rotulo: "Memória de cálculo",
                atual: visao === "memoria",
              },
              ...(comTransicao
                ? [
                    {
                      href: `${hrefBase}?visao=transicao`,
                      rotulo: "Transição",
                      atual: visao === "transicao",
                    },
                  ]
                : []),
            ]}
          />
        )}

        {visao === "resultado" ? (
          <>
            <TabelaDensa
              rotulo="CBS, IBS e Imposto Seletivo por Item"
              colunas={colunas}
              linhas={linhas}
              idDa={(i) => String(i.n)}
              rotuloDaLinha={(i) => i.descricao}
              alturaMaxima="max-h-none"
            />
            <div className="flex flex-wrap items-baseline justify-end gap-x-8 gap-y-2 border-t border-borda pt-3">
              <Definicoes
                className="gap-y-1"
                itens={[
                  {
                    rotulo: "CBS",
                    valor: (
                      <span className="texto-numero">{formatarMoeda(simulacao.totais.cbs)}</span>
                    ),
                  },
                  {
                    rotulo: "IBS",
                    valor: (
                      <span className="texto-numero">{formatarMoeda(simulacao.totais.ibs)}</span>
                    ),
                  },
                  {
                    rotulo: "Imposto Seletivo",
                    valor: (
                      <span className="texto-numero">{formatarMoeda(simulacao.totais.is)}</span>
                    ),
                  },
                ]}
              />
              <p className="flex flex-col items-end">
                <span className="texto-rotulo text-grafite">Total devido</span>
                <span className="texto-numero-grande">
                  {formatarMoeda(simulacao.totais.devido)}
                </span>
              </p>
            </div>
            {!avulsa && (
              <p className="texto-corpo">
                <Link href={`${hrefBase}?visao=memoria`} className={link}>
                  Ver a memória de cálculo, passo a passo
                </Link>
              </p>
            )}
          </>
        ) : null}
        {visao === "transicao" && !avulsa && (
          <TransicaoDaSimulacao
            simulacao={simulacao}
            cargaInicial={cargaAtual}
            aoMudarCarga={aoMudarCarga}
          />
        )}
        {(visao === "memoria" || avulsa) && (
          <Secao titulo="Memória de cálculo">
            <div className="flex flex-col gap-8">
              {linhas.map((i) => (
                <MemoriaCalculo
                  key={i.n}
                  titulo={i.descricao}
                  etapas={i.memoria.map((e) => ({
                    ...e,
                    base: formatarDecimalSeNumero(e.base),
                    valor: formatarDecimalSeNumero(e.valor),
                  }))}
                  total={{
                    rotulo: "Devido neste Item, CBS e IBS",
                    valor: formatarMoeda(somar(i.cbs, i.ibs, i.is)),
                  }}
                  rastreabilidade={{
                    versao: simulacao.versao,
                    baseLegal: i.baseLegal,
                    origem: i.origem,
                    estado: i.estado ? estadoVisual(i.estado) : undefined,
                  }}
                />
              ))}
            </div>
          </Secao>
        )}

        {avulsa && empresas && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-64">
              <Campo rotulo="Salvar na Empresa atendida">
                {(p) => (
                  <Select
                    {...p}
                    value={empresaId}
                    onValueChange={setEmpresaId}
                    opcoes={empresas
                      .filter((e) => !e.arquivada)
                      .map((e) => ({ valor: e.id, rotulo: e.razaoSocial, detalhe: e.cnpj }))}
                  />
                )}
              </Campo>
            </div>
            <Botao variante="primario" carregando={salvando} onClick={salvar}>
              Salvar na Empresa atendida
            </Botao>
          </div>
        )}
        {erroAoSalvar && (
          <Aviso tom="erro" titulo="Não foi possível salvar a Simulação">
            {erroAoSalvar}
          </Aviso>
        )}
      </div>
    </RegiaoComEstados>
  );
};
