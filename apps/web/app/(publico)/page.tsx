import type { Metadata } from "next";
import { fontesDaEdicao } from "../../componentes/landing/fontes";
import { Caderno } from "../../componentes/landing/motion/caderno";
import { RodapePublico } from "../../componentes/rodape-publico";

export const metadata: Metadata = {
  title: { absolute: "Conferai: Classificação e Simulação com a base legal à vista" },
  description:
    "Classificação, Simulação de CBS, IBS e Imposto Seletivo e tabelas oficiais da Reforma Tributária para contadores, com a base legal e a Versão das tabelas em cada resultado. Plano Gratuito sem cartão.",
};

// Landing "Edição do dia" (DESIGN.md, Páginas públicas): o cabeçalho e a navegação são os da edição.
export default function Home() {
  return (
    <div className={`c-pagina ${fontesDaEdicao}`}>
      <main id="conteudo">
        <Caderno />
      </main>
      <RodapePublico />
    </div>
  );
}
