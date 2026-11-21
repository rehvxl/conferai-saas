import {
  Barlow_Condensed,
  Courier_Prime,
  IBM_Plex_Mono,
  Inter_Tight,
  Newsreader,
} from "next/font/google";

// Fontes da landing "Edição do dia" (Google Fonts, licença OFL), servidas pelo próprio site. O painel segue
// com Literata, Atkinson e JetBrains Mono (DESIGN.md).
const serifa = Newsreader({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  variable: "--f-serifa",
});
const sans = Inter_Tight({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--f-sans",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--f-mono",
});
const condensada = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--f-cond",
});
const maquina = Courier_Prime({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--f-maquina",
});

export const fontesDaEdicao = [serifa, sans, mono, condensada, maquina]
  .map((f) => f.variable)
  .join(" ");
