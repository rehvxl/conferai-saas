"use client";

import Link from "next/link";
import { useState } from "react";
import { formatarDecimal, formatarMoeda } from "../../dominio/formatar";
import { anoDe, variacao } from "../../dominio/projecao";
import type { EmpresaAtendida, VersaoDasTabelas } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { ExportarTransicao, MensagemDeExportacao } from "../transicao/comum";
import { linhasDosCenarios } from "../transicao/series";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { GraficoDeLinhas } from "../ui/grafico";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { Secao } from "./simulacao-comum";
import { type LinhaDeCenario, sugeridosDo } from "./transicao-cenarios";

const letras = ["A", "B", "C"] as const;
const sinal = (
  v: ReturnType<typeof variacao>,
  m: (t: string) => string = formatarMoeda,
  comPercentual = true,
) =>
  v.sentido === 0
    ? "sem diferença"
    : `${v.sentido > 0 ? "+" : "−"}${m(v.valor)}${comPercentual && v.percentual ? `, ${v.percentual.replace(".", ",")}%` : ""}`;

export const nomeDoCenario = (i: number, nome: string) => `${letras[i]}, ${nome}`;

// ---- Partes da comparação, usadas na tela e no relatório --------------------------------------

type Cenarios = LinhaDeCenario[];

export const resumoDaComparacao = (cenarios: Cenarios) => {
  const [ref] = cenarios;
  const ultimo = cenarios.at(-1);
  if (!ref || !ultimo || cenarios.length < 2) return "";
  const v = variacao(anoDe(ultimo.transicao, 2033).total, anoDe(ref.transicao, 2033).total);
  const i = cenarios.length - 1;
  return v.sentido === 0
    ? `Em 2033 o Cenário ${letras[i]} tem a mesma carga que o A.`
    : `Em 2033 o Cenário ${letras[i]} fica ${formatarMoeda(v.valor)} ${v.sentido < 0 ? "abaixo" : "acima"} do A.`;
};

type LinhaDePremissa = {
  id: string;
  rotulo: string;
  celula: (c: LinhaDeCenario, i: number) => React.ReactNode;
};

export const PremissasLadoALado = ({ cenarios }: { cenarios: Cenarios }) => {
  const [ref] = cenarios;
  // Mesma ordem de linhas em todas as colunas.
  const premissas: LinhaDePremissa[] = [
    { id: "nome", rotulo: "Nome", celula: (c) => c.cenario.nome },
    { id: "uf", rotulo: "UF de destino", celula: (c) => c.cenario.ufDestino },
    {
      id: "itens",
      rotulo: "Itens",
      celula: (c) => <span className="texto-numero">{c.cenario.itens.length}</span>,
    },
    {
      id: "sug",
      rotulo: "Itens apenas sugeridos",
      celula: (c) => <span className="texto-numero">{sugeridosDo(c.cenario)}</span>,
    },
    {
      id: "base",
      rotulo: "Base anual",
      celula: (c) => <span className="texto-numero">{formatarMoeda(c.transicao.base)}</span>,
    },
    {
      id: "carga",
      rotulo: "Carga atual informada",
      celula: (c) =>
        c.cenario.cargaAtual ? (
          <span className="texto-numero">
            {formatarDecimal(c.cenario.cargaAtual.federal)}% e{" "}
            {formatarDecimal(c.cenario.cargaAtual.subnacional)}%
          </span>
        ) : (
          "Não informada"
        ),
    },
    {
      id: "2033",
      rotulo: "Carga total em 2033",
      celula: (c) => (
        <span className="texto-numero">{formatarMoeda(anoDe(c.transicao, 2033).total)}</span>
      ),
    },
    {
      id: "dif",
      rotulo: "Diferença em 2033 sobre A",
      celula: (c, i) =>
        i === 0 || !ref ? (
          "Referência"
        ) : (
          <span className="texto-numero">
            {sinal(variacao(anoDe(c.transicao, 2033).total, anoDe(ref.transicao, 2033).total))}
          </span>
        ),
    },
  ];
  const colunas: Coluna<LinhaDePremissa>[] = [
    { id: "rotulo", titulo: "Premissa", celula: (p) => p.rotulo },
    ...cenarios.map((c, i) => ({
      id: c.cenario.id,
      titulo: `Cenário ${letras[i]}`,
      celula: (p: LinhaDePremissa) => p.celula(c, i),
    })),
  ];
  return (
    <TabelaDensa
      rotulo="Premissas dos Cenários"
      colunas={colunas}
      linhas={premissas}
      idDa={(p) => p.id}
      rotuloDaLinha={(p) => p.rotulo}
      alturaMaxima="max-h-none"
    />
  );
};

// `compacta` é do PDF: sem "R$" nas células e sem o percentual, para caber na folha A4.
export const CargaPorAno = ({
  cenarios,
  compacta = false,
}: {
  cenarios: Cenarios;
  compacta?: boolean;
}) => {
  const [ref] = cenarios;
  const m = compacta ? (t: string) => formatarDecimal(t) : formatarMoeda;
  const un = compacta ? ", R$" : "";
  const anos = ref?.transicao.anos ?? [];
  type Ano = { ano: number };
  const colunas: Coluna<Ano>[] = [
    { id: "ano", titulo: "Ano", celula: (a) => <span className="texto-codigo">{a.ano}</span> },
    ...cenarios.flatMap((c, i): Coluna<Ano>[] => [
      {
        id: `t${i}`,
        titulo: `Cenário ${letras[i]}${un}`,
        tipo: "numero",
        celula: (a) => m(anoDe(c.transicao, a.ano).total),
      },
      ...(i > 0 && ref
        ? [
            {
              id: `d${i}`,
              titulo: `${letras[i]} menos A`,
              tipo: "numero" as const,
              celula: (a: Ano) =>
                sinal(
                  variacao(anoDe(c.transicao, a.ano).total, anoDe(ref.transicao, a.ano).total),
                  m,
                  !compacta,
                ),
            },
          ]
        : []),
    ]),
  ];
  return (
    <TabelaDensa
      rotulo="Carga total por ano, por Cenário"
      colunas={colunas}
      linhas={anos.map((a) => ({ ano: a.ano }))}
      idDa={(a) => String(a.ano)}
      rotuloDaLinha={(a) => String(a.ano)}
      alturaMaxima="max-h-none"
    />
  );
};

export const GraficoDaComparacao = ({ cenarios }: { cenarios: Cenarios }) => (
  <GraficoDeLinhas
    titulo="Carga total por ano, por Cenário"
    descricao={`Linhas dos Cenários ${cenarios.map((_, i) => letras[i]).join(", ")}, de 2026 a 2033. ${resumoDaComparacao(cenarios)}`}
    categorias={(cenarios[0]?.transicao.anos ?? []).map((a) => String(a.ano))}
    series={linhasDosCenarios(
      cenarios.map((c, i) => ({
        id: c.cenario.id,
        rotulo: nomeDoCenario(i, c.cenario.nome),
        transicao: c.transicao,
      })),
    )}
  />
);

export const AvisoDeSugeridosNaComparacao = ({ cenarios }: { cenarios: Cenarios }) => {
  const com = cenarios.filter((c) => sugeridosDo(c.cenario) > 0);
  if (com.length === 0) return null;
  return (
    <Aviso
      tom="aviso"
      titulo={`${com.length === 1 ? "Um Cenário depende" : `${com.length} Cenários dependem`} de Itens com Classificação apenas sugerida`}
    >
      {com.map((c) => `${letras[cenarios.indexOf(c)]}: ${sugeridosDo(c.cenario)} Itens`).join("; ")}
      . Confirme as Classificações para a comparação não depender de algo não confirmado.
    </Aviso>
  );
};

// ---- R4 Comparar Cenários lado a lado ----------------------------------------------------------

// Dois ou três Cenários, sempre na mesma ordem de linhas. A diferença é sempre sobre o primeiro (A).
export const CompararCenarios = ({
  empresa,
  colunas: cenarios,
  estado,
  versaoVigente,
  ids,
}: {
  empresa: EmpresaAtendida;
  colunas: LinhaDeCenario[];
  estado: string;
  versaoVigente: VersaoDasTabelas;
  ids: string;
}) => {
  const base = `/empresas/${empresa.id}/transicao`;
  const [mensagem, setMensagem] = useState<string | null>(null);
  const regiao: "carregando" | "vazio" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : cenarios.length < 2
        ? "vazio"
        : "completo";
  const resumo = resumoDaComparacao(cenarios);

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo="Comparar Cenários"
        descricao={`Lado a lado, na mesma ordem de linhas, em ${empresa.nomeCurto}.`}
        acoes={
          <>
            <Botao asChild variante="secundario">
              <Link href={base}>Escolher outros Cenários</Link>
            </Botao>
            {regiao === "completo" && (
              <ExportarTransicao
                hrefPdf={`${base}/comparar/relatorio?ids=${ids}`}
                aoPlanilha={() =>
                  setMensagem(
                    "Planilha gerada com as colunas da tela e o bloco de rastreabilidade.",
                  )
                }
              />
            )}
          </>
        }
      />
      <MensagemDeExportacao mensagem={mensagem} aoDispensar={() => setMensagem(null)} />
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versaoVigente.id} />
      )}
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Calculando os Cenários", linhas: 6 }}
        vazio={{
          titulo: "Escolha pelo menos dois Cenários para comparar",
          descricao:
            "A comparação precisa de dois ou três Cenários da mesma Empresa atendida. Marque-os na lista.",
          acao: { rotulo: "Escolher Cenários", href: base },
        }}
        erro={{
          titulo: "Não foi possível comparar os Cenários",
          descricao: "O motor não respondeu. Os Cenários foram mantidos.",
          acao: { rotulo: "Tentar de novo", href: `${base}/comparar?ids=${ids}` },
        }}
      >
        <div className="flex flex-col gap-6">
          <BlocoRastreabilidade
            versao={{ id: versaoVigente.id, data: versaoVigente.data }}
            extras={[
              {
                rotulo: "Cenários",
                valor: <span className="texto-numero">{cenarios.length}</span>,
              },
              { rotulo: "Cronograma", valor: `Da Versão ${versaoVigente.id}, de 2026 a 2033` },
              { rotulo: "Base legal", valor: "Do cClassTrib de cada Item, na Classificação" },
            ]}
          />
          <AvisoDeSugeridosNaComparacao cenarios={cenarios} />
          <Secao titulo="Premissas lado a lado">
            <PremissasLadoALado cenarios={cenarios} />
          </Secao>
          <Secao titulo="Carga total, ano a ano">
            <p aria-live="polite" className="texto-corpo max-w-prose">
              {resumo}
            </p>
            <CargaPorAno cenarios={cenarios} />
          </Secao>
          <Secao titulo="Gráfico">
            <GraficoDaComparacao cenarios={cenarios} />
          </Secao>
        </div>
      </RegiaoComEstados>
    </div>
  );
};
