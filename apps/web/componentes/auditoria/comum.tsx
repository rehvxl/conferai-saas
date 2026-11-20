"use client";

import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  rotuloDaSituacao,
  type SituacaoDoDocumento,
  type SituacaoDoItemDoDocumento,
} from "../../dominio/auditoria";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { Botao } from "../ui/botao";
import { cn } from "../ui/cn";
import {
  IconeARevisar,
  IconeCadeado,
  IconeDivergente,
  IconeFechar,
  IconeVerificar,
} from "../ui/icones";

export const link = "text-nota underline underline-offset-2 rounded-sm";

export const Secao = ({
  titulo,
  children,
  nivel = 2,
}: {
  titulo: string;
  children: ReactNode;
  nivel?: 2 | 3;
}) => {
  const H = nivel === 2 ? "h2" : "h3";
  return (
    <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
      <H
        className={
          nivel === 2
            ? "texto-titulo-secao border-b border-divisor pb-2"
            : "texto-titulo-bloco border-b border-divisor pb-1"
        }
      >
        {titulo}
      </H>
      {children}
    </section>
  );
};

type Visual = {
  rotulo: string;
  Icone: ComponentType<SVGProps<SVGSVGElement>>;
  classes: string;
};

// Situação do documento na Auditoria: ícone, rótulo e cor, nessa ordem de peso. "Não conferido" leva
// contorno tracejado, como o limite dito junto ao dado (princípio 4); nunca se confunde com "sem divergência".
const situacoes: Record<SituacaoDoDocumento, Visual> = {
  conforme: {
    rotulo: rotuloDaSituacao.conforme,
    Icone: IconeVerificar,
    classes: "text-sucesso-texto border-transparent",
  },
  divergente: {
    rotulo: rotuloDaSituacao.divergente,
    Icone: IconeDivergente,
    classes: "text-estado-divergente-texto border-transparent",
  },
  "nao-conferido": {
    rotulo: rotuloDaSituacao["nao-conferido"],
    Icone: IconeARevisar,
    classes: "text-tinta border-dashed border-borda",
  },
  falhou: {
    rotulo: rotuloDaSituacao.falhou,
    Icone: IconeFechar,
    classes: "text-erro-texto border-transparent",
  },
};

export const SeloDaSituacao = ({
  situacao,
  className,
}: {
  situacao: SituacaoDoDocumento;
  className?: string;
}) => {
  const { rotulo, Icone, classes } = situacoes[situacao];
  return (
    <span
      className={cn(
        "texto-rotulo inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1",
        classes,
        className,
      )}
    >
      <Icone width={14} height={14} />
      {rotulo}
    </span>
  );
};

const itens: Record<SituacaoDoItemDoDocumento, Visual> = {
  conforme: {
    rotulo: "Conforme",
    Icone: IconeVerificar,
    classes: "text-sucesso-texto border-transparent",
  },
  divergente: {
    rotulo: "Divergente",
    Icone: IconeDivergente,
    classes: "text-estado-divergente-texto border-transparent",
  },
  "valor-divergente": {
    rotulo: "Valor diverge",
    Icone: IconeDivergente,
    classes: "text-estado-divergente-texto border-transparent",
  },
  "fora-do-catalogo": {
    rotulo: "Fora do catálogo",
    Icone: IconeARevisar,
    classes: "text-tinta border-dashed border-borda",
  },
  "sem-classificacao-confirmada": {
    rotulo: "Sem Classificação confirmada",
    Icone: IconeARevisar,
    classes: "text-tinta border-dashed border-borda",
  },
  "nao-comparado": {
    rotulo: "Não comparado",
    Icone: IconeARevisar,
    classes: "text-grafite border-dashed border-borda",
  },
};

export const ResultadoDoItem = ({ situacao }: { situacao: SituacaoDoItemDoDocumento }) => {
  const { rotulo, Icone, classes } = itens[situacao];
  return (
    <span
      className={cn(
        "texto-rotulo inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1",
        classes,
      )}
    >
      <Icone width={14} height={14} />
      {rotulo}
    </span>
  );
};

// Gratuito (80, Q15): a aba aparece com a marca Pro e a explicação, e leva a C2. Não some, e não finge
// que o recurso está disponível.
export const ExplicacaoPro = ({ empresa }: { empresa: EmpresaAtendida }) => (
  <section aria-labelledby="auditoria-pro" className="flex max-w-3xl flex-col gap-6">
    <div className="flex flex-col gap-3">
      <h2 id="auditoria-pro" className="texto-titulo-secao flex flex-wrap items-center gap-3">
        A Auditoria é um recurso do Plano Pro
        <span className="texto-rotulo inline-flex items-center gap-1 rounded-sm border border-borda px-2 text-grafite">
          <IconeCadeado width={12} height={12} />
          Pro
        </span>
      </h2>
      <p className="texto-corpo max-w-xl">
        Envie os XMLs de NF-e e NFS-e de {empresa.nomeCurto} e o Conferai confere cada documento
        contra a Classificação confirmada do catálogo e a Simulação esperada. O relatório aponta as
        divergências por documento e por item, com a gravidade, a base legal e a Versão das tabelas
        vigente na data de cada documento.
      </p>
    </div>
    <div className="flex flex-col gap-2">
      <h3 className="texto-titulo-bloco">O que a Auditoria faz</h3>
      <ul className="texto-corpo flex max-w-xl list-disc flex-col gap-1 pl-5">
        <li>
          Valida a estrutura de cada XML contra o XSD e as regras dos grupos de CBS, IBS e IS.
        </li>
        <li>Compara cada item do documento com a Classificação confirmada do Item no catálogo.</li>
        <li>Compara os valores de CBS, IBS e IS destacados com os da Simulação esperada.</li>
        <li>Roda em segundo plano para muitos documentos e avisa ao terminar.</li>
        <li>Exporta o relatório em PDF e planilha e gera o DANFSe de uma NFS-e.</li>
      </ul>
    </div>
    <div className="flex flex-col gap-2">
      <h3 className="texto-titulo-bloco">No Plano Gratuito</h3>
      <p className="texto-corpo max-w-xl text-grafite">
        Nada do que você já tem muda: Itens, Classificações e Simulações seguem nos limites do
        Plano. O Pro custa R$ 99 por mês, no cartão, sem plano anual e sem teste automático.
      </p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Botao asChild variante="primario">
        <Link href="/conta/plano?simular=gratuito">Ver o Plano Pro</Link>
      </Botao>
      <Botao asChild variante="fantasma">
        <Link href={`/empresas/${empresa.id}`}>Voltar à visão geral</Link>
      </Botao>
    </div>
  </section>
);
