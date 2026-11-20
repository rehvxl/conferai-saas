// Silhuetas distintas por estado, para o estado nunca depender só de cor (PRODUCT.md, princípio 2).
// A moldura quadrada fica com a marca; nenhum estado a usa.
const formas = {
  sugerida: (
    <circle
      cx="8"
      cy="8"
      r="6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray="3 2"
    />
  ),
  aRevisar: (
    <path
      d="M8 2 15 14H1Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  ),
  confirmada: (
    <>
      <circle cx="8" cy="8" r="6.25" fill="currentColor" />
      <path d="m5 8.2 2 2 4-4.4" fill="none" stroke="var(--cor-papel)" strokeWidth="1.6" />
    </>
  ),
  divergente: (
    <>
      <path
        d="M8 1 15 8 8 15 1 8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M5.5 6.5h5M5.5 9.5h5" stroke="currentColor" strokeWidth="1.4" />
    </>
  ),
} as const;

export type NomeEstado = keyof typeof formas;

export const rotulosEstado: Record<NomeEstado, string> = {
  sugerida: "Sugerida",
  aRevisar: "A revisar",
  confirmada: "Confirmada",
  divergente: "Divergente",
};

const corClasse: Record<NomeEstado, string> = {
  sugerida: "bg-estado-sugerida-fundo text-estado-sugerida-texto",
  aRevisar: "bg-estado-a-revisar-fundo text-estado-a-revisar-texto",
  confirmada: "bg-estado-confirmada-fundo text-estado-confirmada-texto",
  divergente: "bg-estado-divergente-fundo text-estado-divergente-texto",
};

export const Selo = ({ estado }: { estado: NomeEstado }) => (
  <span
    className={`texto-rotulo inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 ${corClasse[estado]}`}
  >
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      {formas[estado]}
    </svg>
    {rotulosEstado[estado]}
  </span>
);

// Selo com a moldura do estado (DESIGN.md, Shapes): Confirmada com moldura dupla de carimbo, Sugerida
// com moldura simples tracejada, A revisar sem moldura. O espaço de 4 px é do contorno externo.
export const SeloComMoldura = ({ estado }: { estado: NomeEstado }) => {
  if (estado === "confirmada")
    return (
      <span className="m-1 inline-block border border-estado-confirmada-texto outline-2 outline-offset-2 outline-estado-confirmada-texto">
        <Selo estado={estado} />
      </span>
    );
  if (estado === "sugerida")
    return (
      <span className="m-1 inline-block border border-dashed border-estado-sugerida-texto">
        <Selo estado={estado} />
      </span>
    );
  return (
    <span className="m-1 inline-block">
      <Selo estado={estado} />
    </span>
  );
};
