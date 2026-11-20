import type { SVGProps } from "react";

// Silhuetas de 16 px, traço de 1,5 px, em currentColor (DESIGN.md, Shapes). Sem fonte de símbolos
// e sem emoji. Decorativos: o significado vem sempre do rótulo ao lado.
type Props = SVGProps<SVGSVGElement>;

const Base = ({ children, ...p }: Props) => (
  <svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...p}
  >
    {children}
  </svg>
);

export const IconeSugerida = (p: Props) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6" strokeDasharray="3 2" />
  </Base>
);

export const IconeARevisar = (p: Props) => (
  <Base {...p}>
    <path d="M8 2 15 14H1Z" />
    <path d="M8 6.5v3.5M8 12v.01" />
  </Base>
);

export const IconeConfirmada = (p: Props) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6.25" fill="currentColor" />
    <path d="m5 8.2 2 2 4-4.4" stroke="var(--cor-papel)" strokeWidth="1.6" />
  </Base>
);

export const IconeDivergente = (p: Props) => (
  <Base {...p}>
    <path d="M8 1 15 8 8 15 1 8Z" />
    <path d="M5.5 6.5h5M5.5 9.5h5" strokeWidth="1.4" />
  </Base>
);

export const IconeInfo = (p: Props) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 7.25v3.75M8 5v.01" />
  </Base>
);

export const IconeSeta = ({ cima, ...p }: Props & { cima?: boolean }) => (
  <Base {...p}>{cima ? <path d="m4 10 4-4 4 4" /> : <path d="m4 6 4 4 4-4" />}</Base>
);

export const IconeOrdem = ({ sentido, ...p }: Props & { sentido?: "asc" | "desc" }) => (
  <Base {...p}>
    <path d="m4.5 6.5 3.5-3.5 3.5 3.5" opacity={sentido === "desc" ? 0.35 : 1} />
    <path d="m4.5 9.5 3.5 3.5 3.5-3.5" opacity={sentido === "asc" ? 0.35 : 1} />
  </Base>
);

export const IconeVerificar = (p: Props) => (
  <Base {...p}>
    <path d="m3 8.5 3.2 3.2L13 4.8" />
  </Base>
);

export const IconeMenos = (p: Props) => (
  <Base {...p}>
    <path d="M3.5 8h9" />
  </Base>
);

export const IconeFechar = (p: Props) => (
  <Base {...p}>
    <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
  </Base>
);

export const IconeBusca = (p: Props) => (
  <Base {...p}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3.5 3.5" />
  </Base>
);

export const IconeCarregando = (p: Props) => (
  <Base {...p}>
    <path
      d="M8 1.75a6.25 6.25 0 1 0 6.25 6.25"
      className="origin-center motion-safe:animate-spin"
    />
  </Base>
);

export const IconeCadeado = (p: Props) => (
  <Base {...p}>
    <rect x="3" y="7" width="10" height="7" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </Base>
);

export const IconeMais = (p: Props) => (
  <Base {...p}>
    <path d="M8 3v10M3 8h10" />
  </Base>
);

export const IconeAlterado = (p: Props) => (
  <Base {...p}>
    <path d="M3 6h10M3 10h10M10 3 13 6M6 13l-3-3" />
  </Base>
);

export const IconeArquivo = (p: Props) => (
  <Base {...p}>
    <path d="M4 1.75h5l3 3v9.5H4z" />
    <path d="M9 1.75v3h3" />
  </Base>
);
