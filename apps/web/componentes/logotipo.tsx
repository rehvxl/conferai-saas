// Marca Carimbo (docs/design/marca/carimbo/*.svg), desenhada em SVG próprio; as cores vêm dos tokens,
// então os dois temas e o contraste seguem o resto da página. Mínimo de 20 px de altura (logotipo) e
// de 32 px (símbolo com moldura dupla).
export const Logotipo = ({ className }: { className?: string }) => (
  <svg viewBox="0 4 706 160" role="img" aria-label="Conferai" className={className}>
    <title>Conferai</title>
    <g
      fill="none"
      strokeWidth="16"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      className="stroke-tinta"
    >
      <path transform="translate(0 0)" d="M81.2 81.9 A42 42 0 1 0 81.2 138.1" />
      <circle transform="translate(104 0)" cx="50" cy="110" r="42" />
      <path transform="translate(222 0)" d="M8 60 V160 M8 102 A34 34 0 0 1 76 102 V160" />
      <path transform="translate(316 0)" d="M30 160 V50 A32 32 0 0 1 62 18 H72 M4 68 H56" />
      <path transform="translate(384 0)" d="M8 110 H92 A42 42 0 1 0 81.2 138.1" />
      <path transform="translate(500 0)" d="M8 60 V160 M8 104 A36 36 0 0 1 44 68 H54" />
      <g transform="translate(568 0)">
        <circle cx="50" cy="110" r="42" />
        <path d="M92 60 V160" />
      </g>
      <path transform="translate(684 0)" d="M8 60 V160" />
    </g>
    <circle cx="692" cy="26" r="11" className="fill-marca" />
  </svg>
);

export const Simbolo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 200" role="img" aria-label="Conferai" className={className}>
    <title>Conferai</title>
    <rect
      x="14"
      y="14"
      width="172"
      height="172"
      fill="none"
      strokeWidth="8"
      className="stroke-marca"
    />
    <rect
      x="28"
      y="28"
      width="144"
      height="144"
      fill="none"
      strokeWidth="4"
      className="stroke-marca"
    />
    <path
      transform="translate(56 -4.5) scale(.95)"
      d="M81.2 81.9 A42 42 0 1 0 81.2 138.1"
      fill="none"
      strokeWidth="16"
      strokeLinecap="butt"
      className="stroke-tinta"
    />
  </svg>
);
