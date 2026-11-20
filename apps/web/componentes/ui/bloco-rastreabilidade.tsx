import type { ReactNode } from "react";
import { type BaseLegal, LinkBaseLegal } from "./citacao-base-legal";
import { cn } from "./cn";
import { type EstadoClassificacao, type Origem, SeloEstado } from "./selo-estado";
import { nomeDaVersao, type VersaoTabelas } from "./selo-versao-tabelas";

const origemPorExtenso = { regra: "Regra da tabela", ia: "IA" } as const;

// Objeto-assinatura do produto (DESIGN.md, Components): nota de rodapé, sem caixa, sem sombra e sem
// fundo. Filete de 2 px em tinta e 64 px no alto, duas colunas, estado como carimbo. Mesmo conteúdo
// em tela, PDF e planilha; sem o bloco, o resultado é um defeito (PRODUCT.md, princípio 1).
export const BlocoRastreabilidade = ({
  versao,
  baseLegal,
  origem,
  estado,
  confirmadaPor,
  confirmadaEm,
  extras,
  className,
}: {
  // Uma Versão, ou várias quando o resultado abrange mais de uma (Auditoria: cada documento usa a
  // Versão vigente na data dele, Q6). Cada Versão pode trazer a contagem de documentos.
  versao: VersaoTabelas | (VersaoTabelas & { documentos?: number })[];
  // Resultado de vários Itens (Simulação) tem base legal, origem e estado por Item, na tabela abaixo:
  // nesse caso o bloco leva só a Versão e as `extras`.
  baseLegal?: BaseLegal;
  origem?: Origem;
  estado?: EstadoClassificacao;
  // Linhas a mais, na mesma forma (data da operação, Classificações usadas).
  extras?: { rotulo: string; valor: ReactNode }[];
  // Quem e quando só existem na Confirmada.
  confirmadaPor?: string;
  confirmadaEm?: string;
  className?: string;
}) => {
  const versoes: (VersaoTabelas & { documentos?: number })[] = Array.isArray(versao)
    ? versao
    : [versao];
  return (
    // biome-ignore lint/a11y/useSemanticElements: <fieldset> é de formulário; aqui é um grupo de leitura
    <div
      role="group"
      aria-label="Rastreabilidade do resultado"
      className={cn("flex flex-col gap-3 py-3", className)}
    >
      <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
      <dl className="texto-tabela grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
        <dt className="texto-rotulo text-grafite">
          {versoes.length > 1 ? "Versões das tabelas" : "Versão das tabelas"}
        </dt>
        <dd className="texto-codigo flex flex-col">
          {versoes.map((v) => (
            <span key={v.id}>
              {nomeDaVersao(v)}, {v.data}
              {v.documentos !== undefined ? (
                <span className="texto-legenda font-sans text-grafite">
                  {" "}
                  ({v.documentos} {v.documentos === 1 ? "documento" : "documentos"})
                </span>
              ) : null}
            </span>
          ))}
        </dd>
        {baseLegal && (
          <>
            <dt className="texto-rotulo text-grafite">Base legal</dt>
            <dd>
              <LinkBaseLegal {...baseLegal} />
            </dd>
          </>
        )}
        {origem && (
          <>
            <dt className="texto-rotulo text-grafite">Origem</dt>
            <dd>{origemPorExtenso[origem]}</dd>
          </>
        )}
        {estado && (
          <>
            <dt className="texto-rotulo text-grafite">Estado</dt>
            <dd className="py-1">
              <SeloEstado estado={estado} />
            </dd>
          </>
        )}
        {extras?.map((e) => (
          <div key={e.rotulo} className="contents">
            <dt className="texto-rotulo text-grafite">{e.rotulo}</dt>
            <dd>{e.valor}</dd>
          </div>
        ))}
        {estado === "confirmada" && confirmadaPor && (
          <>
            <dt className="texto-rotulo text-grafite">Confirmada por</dt>
            <dd>
              {confirmadaPor}
              {confirmadaEm && <span className="texto-codigo">, {confirmadaEm}</span>}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
};
