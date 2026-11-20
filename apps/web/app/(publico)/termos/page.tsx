import type { Metadata } from "next";
import { CabecalhoPublico } from "../../../componentes/cabecalho-publico";
import { RodapePublico } from "../../../componentes/rodape-publico";

export const metadata: Metadata = { title: "Termos de uso" };

// Marca o lugar da tela P3/P4 (modo Read). O texto é redigido pelo projeto e passa por revisão jurídica
// antes da primeira cobrança real (spec, issue #1): não se inventa aqui.
export default function Pagina() {
  return (
    <>
      <CabecalhoPublico />
      <main id="conteudo" className="contentor flex max-w-3xl flex-col gap-4 py-16">
        <h1 className="texto-display">Termos de uso</h1>
        <p className="texto-corpo">
          O texto dos Termos de uso ainda está em redação e passa por revisão jurídica antes da
          primeira cobrança. Ele será publicado aqui, e o aceite no cadastro registra a data.
        </p>
      </main>
      <RodapePublico />
    </>
  );
}
