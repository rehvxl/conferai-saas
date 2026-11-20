import { Progress } from "radix-ui";
import { cn } from "./cn";
import { IconeARevisar } from "./icones";

const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Consumo do Plano (7.4): "usadas de limite", a barra e, perto do limite (80%, suposição 5) ou no
// limite, o estado dito em texto com ícone, nunca só em cor. Sem limite: o texto diz "ilimitadas".
export const MedidorUso = ({
  rotulo,
  usadas,
  limite,
  renovacao,
  className,
}: {
  rotulo: string;
  usadas: number;
  // `null` é ilimitado.
  limite: number | null;
  renovacao?: string;
  className?: string;
}) => {
  const atingido = limite !== null && usadas >= limite;
  const perto = limite !== null && !atingido && usadas / limite >= 0.8;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="texto-rotulo">{rotulo}</p>
        <p className="texto-numero">
          {limite === null ? (
            <>{milhar(usadas)} usadas, ilimitadas</>
          ) : (
            <>
              {milhar(usadas)} de {milhar(limite)}
            </>
          )}
        </p>
      </div>
      {limite !== null && (
        <Progress.Root
          value={usadas}
          max={limite}
          aria-label={`${rotulo}, ${milhar(usadas)} de ${milhar(limite)}`}
          className="h-2 overflow-hidden rounded-sm bg-divisor"
        >
          <Progress.Indicator
            className={cn(
              "h-full w-full origin-left",
              atingido || perto ? "bg-aviso-texto" : "bg-acao-fundo",
            )}
            style={{ transform: `scaleX(${Math.min(usadas / limite, 1)})` }}
          />
        </Progress.Root>
      )}
      <p className="texto-legenda flex flex-wrap items-center gap-x-2 text-grafite">
        {(atingido || perto) && (
          <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
            <IconeARevisar width={14} height={14} />
            {atingido ? "Limite atingido" : "Perto do limite"}
          </span>
        )}
        {renovacao && <span>Renova em {renovacao}.</span>}
      </p>
    </div>
  );
};
