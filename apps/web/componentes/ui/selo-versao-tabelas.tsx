import { cn } from "./cn";
import { IconeARevisar } from "./icones";

// `rotulo` é o nome que a pessoa lê quando o `id` é um identificador técnico (o UUID da Versão real).
export type VersaoTabelas = { id: string; data: string; rotulo?: string };

export const nomeDaVersao = (v: VersaoTabelas) => v.rotulo ?? v.id;

// Para dentro de uma frase: o rótulo da API já diz "Versão 01"; o identificador técnico leva a palavra.
export const versaoPorExtenso = (v: VersaoTabelas) => v.rotulo ?? `Versão ${v.id}`;

// Identificador em mono, com a data. Quando possivelmente desatualizada, o limite é dito em texto,
// com ícone, colado ao dado (princípio 4).
export const SeloVersaoTabelas = ({
  versao,
  desatualizada,
  className,
}: {
  versao: VersaoTabelas;
  desatualizada?: boolean;
  className?: string;
}) => (
  <span className={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
    <span className="texto-codigo inline-flex items-center gap-2 rounded-sm border border-borda px-2 py-0.5 text-tinta">
      {/* "Versão das tabelas 00", não "Versão das tabelas Versão 00": o rótulo já diz Versão. */}
      <span className="texto-rotulo text-grafite">Versão das tabelas</span>
      {nomeDaVersao(versao).replace(/^Versão\s+/, "")}, {versao.data}
    </span>
    {desatualizada && (
      <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
        <IconeARevisar width={14} height={14} />
        possivelmente desatualizada
      </span>
    )}
  </span>
);
