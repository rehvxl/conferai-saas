"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { formatarDecimal, formatarMoeda } from "../../dominio/formatar";
import { anoDe, lerPercentual, rotuloDaFase, somaDeTextos, variacao } from "../../dominio/projecao";
import type { CargaAtual, Transicao } from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto } from "../ui/campo";
import { Definicoes } from "../ui/definicoes";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { type Coluna, TabelaDensa } from "../ui/tabela";

// ---- Carga atual informada ---------------------------------------------------------------------

const paraTela = (t?: string) => (t ? t.replace(".", ",") : "");

const MSG = "Informe um percentual de 0 a 100, com até duas casas, como 9,25.";

// Os dois campos da carga atual, com validação. `carga` só existe quando os dois valem: o resultado
// recalcula sozinho e não há botão de "aplicar".
export const usarCargaAtual = (inicial?: CargaAtual) => {
  const [federal, setFederal] = useState(paraTela(inicial?.federal));
  const [subnacional, setSubnacional] = useState(paraTela(inicial?.subnacional));
  const f = lerPercentual(federal);
  const s = lerPercentual(subnacional);
  const vazio = !federal.trim() && !subnacional.trim();
  const erro = (texto: string, v: string | null) =>
    texto.trim() ? (v === null ? MSG : undefined) : vazio ? undefined : "Informe 0 se não houver.";
  return {
    federal,
    subnacional,
    setFederal,
    setSubnacional,
    limpar: () => {
      setFederal("");
      setSubnacional("");
    },
    vazio,
    erroFederal: erro(federal, f),
    erroSubnacional: erro(subnacional, s),
    carga: f !== null && s !== null ? { federal: f, subnacional: s } : undefined,
  };
};

export const CamposDaCargaAtual = ({ c }: { c: ReturnType<typeof usarCargaAtual> }) => (
  <div className="flex flex-col gap-3">
    <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
      <Campo
        rotulo="PIS, Cofins e IPI, % do valor"
        erro={c.erroFederal}
        ajuda="Os tributos federais que a CBS substitui."
      >
        {(p) => (
          <CampoTexto
            {...p}
            inputMode="decimal"
            className="texto-numero text-right"
            value={c.federal}
            onChange={(e) => c.setFederal(e.target.value)}
          />
        )}
      </Campo>
      <Campo
        rotulo="ICMS e ISS, % do valor"
        erro={c.erroSubnacional}
        ajuda="Os tributos de Estados e Municípios que o IBS substitui."
      >
        {(p) => (
          <CampoTexto
            {...p}
            inputMode="decimal"
            className="texto-numero text-right"
            value={c.subnacional}
            onChange={(e) => c.setSubnacional(e.target.value)}
          />
        )}
      </Campo>
    </div>
    <p className="texto-legenda max-w-prose text-grafite">
      A carga atual vem de você: depende do regime, da UF e do Item, e o Conferai não a presume.
    </p>
    {!c.vazio && (
      <div>
        <Botao variante="fantasma" onClick={c.limpar}>
          Limpar a carga atual
        </Botao>
      </div>
    )}
  </div>
);

export const AvisoSemCargaAtual = () => (
  <Aviso tom="info" titulo="Sem carga atual informada, não há o que comparar">
    A tabela e o gráfico mostram só a CBS e o IBS de cada ano. Informe a carga atual dos tributos
    que serão extintos para ver o antes e a diferença.
  </Aviso>
);

// ---- Tabela ano a ano --------------------------------------------------------------------------

type Linha = {
  chave: string;
  ano: string;
  fase: string;
  cbs: string | null;
  ibs: string | null;
  atuais: string | null;
  total: string;
  diferenca: string | null;
};

const sinal = (
  v: ReturnType<typeof variacao>,
  m: (t: string) => string = formatarMoeda,
  comPercentual = true,
) =>
  v.sentido === 0
    ? "sem diferença"
    : `${v.sentido > 0 ? "+" : "−"}${m(v.valor)}${comPercentual && v.percentual ? `, ${v.percentual.replace(".", ",")}%` : ""}`;

const dash = "—";

export const TabelaDaTransicao = ({
  transicao: t,
  rotulo = "Carga ano a ano, de 2026 a 2033",
  compacta = false,
}: {
  transicao: Transicao;
  rotulo?: string;
  // No PDF a folha é estreita: valores sem "R$" (a unidade vai no cabeçalho) e títulos curtos.
  compacta?: boolean;
}) => {
  const comAntes = !!t.antes;
  const m = compacta ? (v: string) => formatarDecimal(v) : formatarMoeda;
  const un = compacta ? ", R$" : "";
  const linhas: Linha[] = [
    ...(t.antes
      ? [
          {
            chave: "antes",
            ano: "Antes",
            fase: compacta ? "" : "carga atual informada",
            cbs: null,
            ibs: null,
            atuais: t.antes,
            total: t.antes,
            diferenca: null,
          },
        ]
      : []),
    ...t.anos.map((a) => ({
      chave: String(a.ano),
      ano: String(a.ano),
      fase: compacta ? "" : rotuloDaFase(a.fase),
      cbs: a.cbs,
      ibs: a.ibs,
      atuais: somaDeTextos(a.federais, a.subnacionais),
      total: a.total,
      diferenca: t.antes ? sinal(variacao(a.total, t.antes), m, !compacta) : null,
    })),
  ];
  const colunas: Coluna<Linha>[] = [
    {
      id: "ano",
      titulo: "Ano",
      celula: (l) => (
        <span className="whitespace-nowrap">
          <span className="texto-codigo">{l.ano}</span>
          {l.fase && <span className="texto-legenda text-grafite">, {l.fase}</span>}
        </span>
      ),
    },
    {
      id: "cbs",
      titulo: `CBS${un}`,
      tipo: "numero",
      celula: (l) => (l.cbs ? m(l.cbs) : dash),
    },
    {
      id: "ibs",
      titulo: `IBS${un}`,
      tipo: "numero",
      celula: (l) => (l.ibs ? m(l.ibs) : dash),
    },
    ...(t.cargaAtual
      ? [
          {
            id: "atuais",
            titulo: compacta ? "Atuais, R$" : "Tributos atuais que restam",
            tipo: "numero" as const,
            celula: (l: Linha) => (l.atuais ? m(l.atuais) : dash),
          },
        ]
      : []),
    {
      id: "total",
      titulo: `${comAntes ? "Carga total" : "CBS e IBS"}${un}`,
      tipo: "numero",
      celula: (l) => m(l.total),
    },
    ...(comAntes
      ? [
          {
            id: "diferenca",
            titulo: compacta ? "Sobre o antes" : "Diferença sobre o antes",
            tipo: "numero" as const,
            celula: (l: Linha) => l.diferenca ?? dash,
          },
        ]
      : []),
  ];
  return (
    <TabelaDensa
      rotulo={rotulo}
      colunas={colunas}
      linhas={linhas}
      idDa={(l) => l.chave}
      rotuloDaLinha={(l) => l.ano}
      alturaMaxima="max-h-none"
    />
  );
};

export const ResumoDaTransicao = ({ transicao: t }: { transicao: Transicao }) => {
  const u = anoDe(t, 2033);
  const v = t.antes ? variacao(u.total, t.antes) : null;
  return (
    <p aria-live="polite" className="texto-corpo max-w-prose">
      Em <span className="texto-codigo">2033</span> a carga de CBS e IBS é{" "}
      <span className="texto-numero">{formatarMoeda(u.total)}</span>
      {v && t.antes ? (
        v.sentido === 0 ? (
          <>, igual à carga atual informada.</>
        ) : (
          <>
            ,{v.percentual ? ` ${v.percentual.replace(".", ",")}%` : ""}{" "}
            {v.sentido < 0 ? "abaixo" : "acima"} da carga atual informada (
            <span className="texto-numero">{formatarMoeda(t.antes)}</span>).
          </>
        )
      ) : (
        <>.</>
      )}
    </p>
  );
};

// ---- Premissas e o que não está coberto --------------------------------------------------------

export const PremissasDaTransicao = ({
  transicao: t,
  linhas = [],
}: {
  transicao: Transicao;
  linhas?: { rotulo: string; valor: ReactNode }[];
}) => (
  <Definicoes
    itens={[
      ...linhas,
      {
        rotulo: "UF de destino",
        valor: (
          <>
            <span className="texto-codigo">{t.ufDestino}</span>, IBS de referência{" "}
            <span className="texto-numero">{formatarDecimal(t.aliquotas.ibs)}%</span>, CBS de
            referência <span className="texto-numero">{formatarDecimal(t.aliquotas.cbs)}%</span>
          </>
        ),
      },
      {
        rotulo: "Carga atual",
        valor: t.cargaAtual ? (
          <>
            PIS, Cofins e IPI{" "}
            <span className="texto-numero">{formatarDecimal(t.cargaAtual.federal)}%</span>, ICMS e
            ISS <span className="texto-numero">{formatarDecimal(t.cargaAtual.subnacional)}%</span>,
            informada por você
          </>
        ) : (
          "Não informada"
        ),
      },
      {
        rotulo: "Valores",
        valor: "Os mesmos em todos os anos, sem correção por inflação nem mudança de preço.",
      },
      {
        rotulo: "Não cobre",
        valor:
          "Créditos, compensação do recolhimento de teste de 2026, Imposto Seletivo, regimes especiais e Simples Nacional.",
      },
    ]}
  />
);

// ---- Exportar ----------------------------------------------------------------------------------

export const ExportarTransicao = ({
  hrefPdf,
  aoPlanilha,
}: {
  hrefPdf: string;
  aoPlanilha: () => void;
}) => {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  useAtalho("e", () => setAberto(true), { shift: true });
  return (
    <MenuSuspenso
      rotulo="Exportar"
      alinhar="end"
      atalhoDoGatilho="Shift+E"
      aberto={aberto}
      aoMudarAberto={setAberto}
      gatilho={
        <>
          Exportar <Tecla>Shift E</Tecla>
        </>
      }
      itens={[
        {
          rotulo: "PDF do relatório, com o nome do escritório e o CRC",
          aoEscolher: () => router.push(hrefPdf),
        },
        { rotulo: "Planilha, com as colunas da tela", aoEscolher: aoPlanilha },
      ]}
    />
  );
};

export const MensagemDeExportacao = ({
  mensagem,
  aoDispensar,
}: {
  mensagem: string | null;
  aoDispensar: () => void;
}) =>
  mensagem ? (
    <Aviso
      tom="sucesso"
      titulo={mensagem}
      acao={
        <Botao variante="fantasma" onClick={aoDispensar}>
          Dispensar
        </Botao>
      }
    />
  ) : null;
