import { SeloComMoldura } from "./selo";

// Bloco de rastreabilidade (DESIGN.md, Components): forma de nota de rodapé, sem caixa e sem sombra,
// com um filete curto no alto, rótulos à esquerda e valores à direita. Confirmada leva a moldura dupla
// de carimbo; Sugerida, a moldura simples tracejada. Os valores são sempre de preenchimento: este
// componente ainda não recebe dado do motor.
const Linha = ({ rotulo, children }: { rotulo: string; children: React.ReactNode }) => (
  <>
    <dt className="texto-rotulo text-grafite">{rotulo}</dt>
    <dd className="texto-tabela min-w-0">{children}</dd>
  </>
);

const Cod = ({ children }: { children: string }) => (
  <code className="texto-codigo">{children}</code>
);

export const CabecalhoDoItem = () => (
  <div className="flex flex-col gap-1">
    <p className="texto-titulo-bloco">Descrição do Item</p>
    <p className="texto-codigo text-grafite">
      NCM <span className="whitespace-nowrap">0000.00.00</span>, cClassTrib{" "}
      <span className="whitespace-nowrap">000000</span>
    </p>
  </div>
);

export const BlocoRastreabilidade = ({ estado }: { estado: "sugerida" | "confirmada" }) => {
  const confirmada = estado === "confirmada";
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
        <Linha rotulo="Versão das tabelas">
          <Cod>AAAA-MM-DD</Cod>
        </Linha>
        <Linha rotulo="Base legal">
          <span className="text-nota underline underline-offset-2">LC 214/2025</span>
        </Linha>
        <Linha rotulo="Origem">IA</Linha>
        <Linha rotulo="Estado">
          <SeloComMoldura estado={estado} />
        </Linha>
        {confirmada && (
          <>
            <Linha rotulo="Confirmada por">Nome da Conta</Linha>
            <Linha rotulo="Em">
              <Cod>AAAA-MM-DD</Cod>
            </Linha>
          </>
        )}
      </dl>
    </div>
  );
};
