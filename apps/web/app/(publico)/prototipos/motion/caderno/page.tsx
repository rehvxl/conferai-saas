import type { Metadata } from "next";
import { fontesDaEdicao } from "../../../../../componentes/landing/fontes";
import { Caderno } from "../../../../../componentes/landing/motion/caderno";

export const metadata: Metadata = { title: "Landing v2: edição do dia" };

export default function Pagina() {
  return (
    <div className={fontesDaEdicao}>
      <Caderno prototipo />
    </div>
  );
}
