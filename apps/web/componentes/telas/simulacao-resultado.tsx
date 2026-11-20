"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { CargaAtual, EmpresaAtendida, Simulacao, VersaoDasTabelas } from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { LinkBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { MemoriaCalculo } from "../ui/memoria-calculo";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { SeloEstado } from "../ui/selo-estado";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import {
  AvisoDeDependencia,
  dependeDeSugerida,
  estadoVisual,
  formatarDecimalSeNumero,
  link,
  Secao,
  somar,
} from "./simulacao-comum";
import { TransicaoDaSimulacao } from "./transicao-simulacao";

// ---- Resultado (S4 e, inline, S3) --------------------------------------------------------------

const classificacoesUsadas = (s: Simulacao) => {
  const c = (e: string) => s.itens.filter((i) => i.estado === e).length;
  return [
    c("confirmada") && `${c("confirmada")} confirmada${c("confirmada") > 1 ? "s" : ""}`,
    c("sugerida") + c("a-revisar") &&
      `${c("sugerida") + c("a-revisar")} sugerida${c("sugerida") + c("a-revisar") > 1 ? "s" : ""}`,
  ]
    .filter(Boolean)
    .join(", ");
};

export const ResultadoDaSimulacao = ({
  simulacao,
  empresa,
  versaoVigente,
  visao,
  estado,
  empresas,
  hrefBase,
  cargaAtual,
}: {
  simulacao: Simulacao;
  empresa?: EmpresaAtendida;
  versaoVigente: VersaoDasTabelas;
  visao: "resultado" | "memoria" | "transicao";
  estado: string;
  // Só na Simulação avulsa: Empresas para "Salvar na Empresa atendida".
  empresas?: EmpresaAtendida[];
  hrefBase: string;
  // Carga atual que o contador informou na Simulação (R1); sem ela não há o "antes".
  cargaAtual?: CargaAtual;
}) => {
  const router = useRouter();
  const [menuAberto, setMenuAberto] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [empresaId, setEmpresaId] = useState(empresas?.find((e) => !e.arquivada)?.id ?? "");
  const avulsa = !empresa;
  const desatualizada = simulacao.versao.id !== versaoVigente.id;
  const sugeridas = dependeDeSugerida(simulacao);
  const [cargaEditada, setCargaEditada] = useState(cargaAtual);
  const aoMudarCarga = useCallback((c: CargaAtual | undefined) => setCargaEditada(c), []);
  const hrefRelatorio = `${hrefBase}/relatorio${
    cargaEditada ? `?federal=${cargaEditada.federal}&subnacional=${cargaEditada.subnacional}` : ""
  }`;
  useAtalho("e", () => setMenuAberto(true), { shift: true });

  const colunas: Coluna<Simulacao["itens"][number]>[] = [
    { id: "item", titulo: "Item", celula: (i) => i.descricao },
    {
      id: "estado",
      titulo: "Estado da Classificação",
      celula: (i) => <SeloEstado estado={estadoVisual(i.estado)} />,
    },
    { id: "cclasstrib", titulo: "cClassTrib", tipo: "codigo", celula: (i) => i.cClassTrib },
    { id: "base", titulo: "Base legal", celula: (i) => <LinkBaseLegal {...i.baseLegal} /> },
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
            <h1 className="texto-titulo-pagina">Simulação {simulacao.numero}</h1>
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
              itens={[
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
              ]}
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
        {estado === "desatualizadas" && (
          <AvisoTabelasDesatualizadas
            ultimaSincronizacao="12/11/2026"
            versaoId={simulacao.versao.id}
          />
        )}
        {desatualizada && (
          <Aviso
            tom="aviso"
            titulo={`Esta Simulação usou a Versão ${simulacao.versao.id}; a vigente é a ${versaoVigente.id}`}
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
        {avulsa && (
          <Aviso tom="info" titulo="Esta Simulação não está salva">
            Salve numa Empresa atendida para consultar depois. Esta Simulação já consumiu uma do
            limite do mês.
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
              {
                href: `${hrefBase}?visao=transicao`,
                rotulo: "Transição",
                atual: visao === "transicao",
              },
            ]}
          />
        )}

        {visao === "resultado" ? (
          <>
            <TabelaDensa
              rotulo="CBS, IBS e Imposto Seletivo por Item"
              colunas={colunas}
              linhas={simulacao.itens}
              idDa={(i) => i.descricao}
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
              {simulacao.itens.map((i) => (
                <MemoriaCalculo
                  key={i.descricao}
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
                    origem: "ia",
                    estado: estadoVisual(i.estado),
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
            <Botao
              variante="primario"
              onClick={() => router.push(`/empresas/${empresaId}/simulacoes/s_0005`)}
            >
              Salvar na Empresa atendida
            </Botao>
          </div>
        )}
      </div>
    </RegiaoComEstados>
  );
};
