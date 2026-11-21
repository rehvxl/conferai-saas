import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Protótipos de motion" };

const opcoes = [
  {
    href: "/prototipos/motion/caderno",
    titulo: "Landing v2: edição do dia",
    tecnica:
      "Caderno de economia e formulário contínuo, com GSAP, ScrollTrigger, SplitText e Lenis",
    texto:
      "A landing como a edição diária do Conferai: manchete, colunas com fio, a citação da lei datilografada e os Itens do dia como cotações; o caderno de Classificação em formulário contínuo que se preenche preso à rolagem; a edição extra da nova Versão com o antes e o depois; a agenda da madrugada e os Planos nos classificados.",
    custo:
      "Direção recomendada. Fontes livres do Google (Newsreader, Inter Tight, IBM Plex Mono, Barlow Condensed, Courier Prime).",
  },
  {
    href: "/prototipos/motion/editorial",
    titulo: "A. Coreografia editorial",
    tecnica: "GSAP, ScrollTrigger, SplitText e Lenis",
    texto:
      "Abertura coreografada (título por linha, dígitos que rolam até o cClassTrib, selo de estado), cena presa à rolagem que leva o Item de sem Classificação a Confirmada e ao aviso de nova Versão, e esteira de códigos reais. A linha da página de referência.",
    custo:
      "Leve (cerca de 70 KB). Funciona em todo navegador; no celular a cena presa precisa de ajuste fino.",
  },
  {
    href: "/prototipos/motion/interface",
    titulo: "B. Interface que responde",
    tecnica: "Motion (Framer Motion)",
    texto:
      "O visitante faz o fluxo: importa a planilha (as linhas voam para o catálogo), roda Classificar todos (selos chegam com mola), abre um Item e confirma. Vende o produto pelo uso, não pela rolagem.",
    custo: "Médio (cerca de 40 KB). Ótimo no celular; depende de o visitante clicar.",
  },
  {
    href: "/prototipos/motion/automacao",
    titulo: "C. O que o Conferai faz por você",
    tecnica: "GSAP, ScrollTrigger e Lenis",
    texto:
      "Uma manhã no escritório: a rolagem avança o relógio e o registro mostra o que o sistema fez sozinho (tabelas sincronizadas, Versões comparadas, aviso, planilha importada, Classificar todos, PDF), com o painel da carteira mudando a cada evento. Depois, a lista do trabalho manual que deixa de existir.",
    custo:
      "Leve. Vende automação com capacidades reais da onda 1; números e horários são de exemplo.",
  },
] as const;

export default function Pagina() {
  return (
    <section className="contentor flex flex-col gap-10 py-16">
      <div className="flex max-w-[60ch] flex-col gap-4">
        <h1 className="texto-display">Três direções de motion.</h1>
        <p className="text-lg">
          O mesmo conteúdo real (o Leite UHT, NCM 0401.10.10, cClassTrib 200003, art. 125 da LC
          214/2025, tabelas V0073), com três linhas técnicas. Em todas, passar o mouse na base legal
          abre o trecho da lei. Dá para combinar: a abertura de A, a manhã de C e o fluxo de B.
        </p>
      </div>
      <ul>
        {opcoes.map((o) => (
          <li
            key={o.href}
            className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-divisor py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16"
          >
            <div className="flex flex-col gap-1">
              <h2 className="texto-titulo-secao">
                <Link href={o.href} className="underline underline-offset-4 hover:text-nota">
                  {o.titulo}
                </Link>
              </h2>
              <p className="texto-legenda text-grafite">{o.tecnica}</p>
            </div>
            <div className="flex max-w-[64ch] flex-col gap-2">
              <p className="texto-corpo">{o.texto}</p>
              <p className="texto-legenda text-grafite">{o.custo}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
