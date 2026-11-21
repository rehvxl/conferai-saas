import type { Metadata } from "next";
import {
  Barlow_Condensed,
  Courier_Prime,
  IBM_Plex_Mono,
  Inter_Tight,
  Newsreader,
} from "next/font/google";
import { Caderno } from "../../../../../componentes/landing/motion/caderno";
import "./caderno.css";

// Fontes da direção "Edição do dia" (Google Fonts, licença livre), servidas pelo próprio site.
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

export const metadata: Metadata = { title: "Landing v2: edição do dia" };

export default function Pagina() {
  return (
    <div
      className={`${serifa.variable} ${sans.variable} ${mono.variable} ${condensada.variable} ${maquina.variable}`}
    >
      <Caderno />
    </div>
  );
}
