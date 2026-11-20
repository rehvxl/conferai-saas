import { cn } from "./cn";
import { IconeARevisar } from "./icones";

export type VersaoTabelas = { id: string; data: string };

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
      <span className="texto-rotulo text-grafite">Versão das tabelas</span>
      {versao.id}, {versao.data}
    </span>
    {desatualizada && (
      <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
        <IconeARevisar width={14} height={14} />
        possivelmente desatualizada
      </span>
    )}
  </span>
);
