import { type BaseLegal, LinkBaseLegal } from "./citacao-base-legal";
import { cn } from "./cn";
import { type EstadoClassificacao, type Origem, SeloEstado } from "./selo-estado";
import type { VersaoTabelas } from "./selo-versao-tabelas";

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
  className,
}: {
  versao: VersaoTabelas;
  baseLegal: BaseLegal;
  origem: Origem;
  estado: EstadoClassificacao;
  // Quem e quando só existem na Confirmada.
  confirmadaPor?: string;
  confirmadaEm?: string;
  className?: string;
}) => (
  // biome-ignore lint/a11y/useSemanticElements: <fieldset> é de formulário; aqui é um grupo de leitura
  <div
    role="group"
    aria-label="Rastreabilidade do resultado"
    className={cn("flex flex-col gap-3 py-3", className)}
  >
    <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
    <dl className="texto-tabela grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
      <dt className="texto-rotulo text-grafite">Versão das tabelas</dt>
      <dd className="texto-codigo">
        {versao.id}, {versao.data}
      </dd>
      <dt className="texto-rotulo text-grafite">Base legal</dt>
      <dd>
        <LinkBaseLegal {...baseLegal} />
      </dd>
      <dt className="texto-rotulo text-grafite">Origem</dt>
      <dd>{origemPorExtenso[origem]}</dd>
      <dt className="texto-rotulo text-grafite">Estado</dt>
      <dd className="py-1">
        <SeloEstado estado={estado} />
      </dd>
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
