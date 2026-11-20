import type { Metadata } from "next";
import { BlocoRastreabilidade, CabecalhoDoItem } from "../../componentes/bloco-rastreabilidade";
import { Botao } from "../../componentes/botao";
import { CabecalhoPublico } from "../../componentes/cabecalho-publico";
import { RodapePublico } from "../../componentes/rodape-publico";
import { SeloComMoldura } from "../../componentes/selo";

export const metadata: Metadata = {
  title: { absolute: "Conferai: Classificação e Simulação com a base legal à vista" },
  description:
    "Classificação e Simulação da Reforma Tributária para contadores, com a base legal e a Versão das tabelas em cada resultado. Plano Gratuito sem cartão.",
};

const tarefas = [
  { titulo: "Classificação", texto: "Sugere NCM ou NBS e CST/cClassTrib, com a base legal." },
  { titulo: "Simulação", texto: "Calcula CBS, IBS e Imposto Seletivo, com memória de cálculo." },
  { titulo: "Tabelas oficiais", texto: "Mostra o que mudou entre duas Versões das tabelas." },
  { titulo: "Exportação", texto: "PDF e planilha com a base legal em cada página." },
  { titulo: "Auditoria", texto: "Compara NF-e e NFS-e com a Classificação. Em desenvolvimento." },
];

const estados = [
  { estado: "sugerida", texto: "Proposta pela IA ou por regra." },
  { estado: "aRevisar", texto: "Confiança baixa ou sem validação." },
  { estado: "confirmada", texto: "Só você confirma, com data registrada." },
] as const;

export default function Home() {
  return (
    <>
      <CabecalhoPublico />
      <main id="conteudo">
        <section aria-labelledby="titulo-hero" className="contentor">
          <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-12 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-6">
              <h1 id="titulo-hero" className="texto-display min-w-0">
                Todo resultado mostra de onde veio.
              </h1>
              <p className="max-w-[40ch] text-lg">
                Classificação e Simulação de CBS e IBS para contadores, com base legal.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
                <Botao href="/precos" variante="terciario">
                  Ver os preços
                </Botao>
              </div>
            </div>
            <figure className="flex min-w-0 flex-col gap-4 bg-painel p-6 sm:p-10">
              <figcaption className="texto-legenda text-grafite">
                Exemplo da forma, com valores de preenchimento.
              </figcaption>
              <CabecalhoDoItem />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-8 sm:grid-cols-2 sm:gap-10">
                <BlocoRastreabilidade estado="sugerida" />
                <div className="sm:border-l sm:border-divisor sm:pl-10">
                  <BlocoRastreabilidade estado="confirmada" />
                </div>
              </div>
            </figure>
          </div>
        </section>

        <section aria-labelledby="titulo-tarefas" className="border-t border-divisor py-16">
          <div className="contentor flex flex-col gap-10">
            <h2 id="titulo-tarefas" className="texto-titulo-pagina">
              Da Classificação à exportação
            </h2>
            <ul>
              {tarefas.map((t) => (
                <li
                  key={t.titulo}
                  className="grid grid-cols-[minmax(0,1fr)] gap-2 border-t border-divisor py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16"
                >
                  <h3 className="texto-titulo-secao">{t.titulo}</h3>
                  <p className="texto-corpo max-w-[60ch]">{t.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-estados" className="border-t border-divisor py-16">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-4">
              <h2 id="titulo-estados" className="texto-titulo-pagina">
                Sugerida não se passa por confirmada.
              </h2>
              <p className="texto-legenda max-w-[40ch] text-grafite">
                A responsabilidade é do profissional.
              </p>
            </div>
            <ul className="min-w-0">
              {estados.map((e) => (
                <li
                  key={e.estado}
                  className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 border-t border-divisor py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6"
                >
                  <span className="self-start sm:self-center">
                    <SeloComMoldura estado={e.estado} />
                  </span>
                  <p className="texto-corpo">{e.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-precos" className="bg-painel py-12">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-4">
              <h2 id="titulo-precos" className="texto-titulo-pagina">
                Comece pelo Plano Gratuito.
              </h2>
              <p className="texto-corpo max-w-[60ch]">
                1 Empresa atendida, 20 Classificações e 20 Simulações por mês, sem cartão.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
            </div>
          </div>
        </section>
      </main>
      <RodapePublico />
    </>
  );
}
