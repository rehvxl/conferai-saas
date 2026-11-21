import type { Metadata } from "next";
import { CarimboWebgl } from "../../../../../componentes/landing/motion/webgl";

export const metadata: Metadata = { title: "Motion B: carimbo em WebGL" };

export default function Pagina() {
  return <CarimboWebgl />;
}
