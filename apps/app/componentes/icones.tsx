import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useCores } from "./tema";

// Silhuetas de traço de 1,5 px em 16 px, as mesmas do web (`apps/web/componentes/ui/icones.tsx`), mais as
// cinco das abas. Decorativas: o significado vem do rótulo ao lado. No aparelho, as abas e a navegação
// trocam por SF Symbols (iOS) e Material Symbols (Android); o protótipo desenha o mesmo no navegador.
type Cor = string;
type P = { tamanho?: number; cor?: Cor };

const Base = ({ children, tamanho = 16, cor }: P & { children: ReactNode }) => {
  const c = useCores();
  return (
    <Svg
      viewBox="0 0 16 16"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke={cor ?? c.tinta}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {children}
    </Svg>
  );
};

export const IconeSugerida = (p: P) => (
  <Base {...p}>
    <Circle cx="8" cy="8" r="6" strokeDasharray="3 2" />
  </Base>
);
export const IconeARevisar = (p: P) => (
  <Base {...p}>
    <Path d="M8 2 15 14H1Z" />
    <Path d="M8 6.5v3.5M8 12v.01" />
  </Base>
);
export const IconeConfirmada = (p: P) => {
  const c = useCores();
  return (
    <Base {...p}>
      <Circle cx="8" cy="8" r="6.25" fill={p.cor ?? c.tinta} />
      <Path d="m5 8.2 2 2 4-4.4" stroke={c.papel} strokeWidth={1.6} />
    </Base>
  );
};
export const IconeDivergente = (p: P) => (
  <Base {...p}>
    <Path d="M8 1 15 8 8 15 1 8Z" />
    <Path d="M5.5 6.5h5M5.5 9.5h5" strokeWidth={1.4} />
  </Base>
);
export const IconeInfo = (p: P) => (
  <Base {...p}>
    <Circle cx="8" cy="8" r="6.25" />
    <Path d="M8 7.25v3.75M8 5v.01" />
  </Base>
);
export const IconeSeta = ({ direita, ...p }: P & { direita?: boolean }) => (
  <Base {...p}>{direita ? <Path d="m6 3 5 5-5 5" /> : <Path d="m10 3-5 5 5 5" />}</Base>
);
export const IconeBusca = (p: P) => (
  <Base {...p}>
    <Circle cx="7" cy="7" r="4.5" />
    <Path d="m10.5 10.5 3.5 3.5" />
  </Base>
);
export const IconeVerificar = (p: P) => (
  <Base {...p}>
    <Path d="m3 8.5 3.2 3.2L13 4.8" />
  </Base>
);
export const IconeCadeado = (p: P) => (
  <Base {...p}>
    <Rect x="3" y="7" width="10" height="7" />
    <Path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </Base>
);

// Abas: Empresas atendidas, Simulação, Tabelas, Avisos, Conta.
export const IconeEmpresas = (p: P) => (
  <Base {...p}>
    <Rect x="2.5" y="2" width="8" height="12" />
    <Path d="M10.5 6.5h3v7.5h-3M5 5h3M5 8h3M5 11h3" />
  </Base>
);
export const IconeSimulacao = (p: P) => (
  <Base {...p}>
    <Rect x="3" y="1.75" width="10" height="12.5" />
    <Path d="M5.5 4.5h5M5.5 8h1M9.5 8h1M5.5 11h1M9.5 11h1" />
  </Base>
);
export const IconeTabelas = (p: P) => (
  <Base {...p}>
    <Rect x="2" y="3" width="12" height="10" />
    <Path d="M2 6.5h12M2 10h12M6 3v10" />
  </Base>
);
export const IconeAvisos = (p: P) => (
  <Base {...p}>
    <Path d="M3.5 11.5V7a4.5 4.5 0 0 1 9 0v4.5L14 13H2Z" />
    <Path d="M6.5 14.5h3" />
  </Base>
);
export const IconeConta = (p: P) => (
  <Base {...p}>
    <Circle cx="8" cy="5.5" r="2.75" />
    <Path d="M2.75 14c.5-2.75 2.5-4.25 5.25-4.25S12.75 11.25 13.25 14" />
  </Base>
);
