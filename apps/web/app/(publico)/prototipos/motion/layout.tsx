import type { Metadata } from "next";
import { CabecalhoPublico } from "../../../../componentes/cabecalho-publico";
import "./motion.css";
import "./paletas.css";

// Protótipos de motion da landing, para o Douglas escolher a direção: fora da busca e sem link no site.
export const metadata: Metadata = { robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="bg-estado-a-revisar-fundo">
        <p className="contentor texto-legenda py-2 text-estado-a-revisar-texto">
          Protótipo de motion para decidir a direção da landing. Não é a página publicada.
        </p>
      </div>
      <CabecalhoPublico />
      <main id="conteudo">{children}</main>
    </>
  );
}
