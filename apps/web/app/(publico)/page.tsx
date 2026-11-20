import type { Metadata } from "next";
import { Botao } from "../../componentes/botao";
import { CabecalhoPublico } from "../../componentes/cabecalho-publico";
import { Documento, DocumentoVivo } from "../../componentes/landing/documento-vivo";
import { RodapePublico } from "../../componentes/rodape-publico";
import { Selo, SeloComMoldura } from "../../componentes/selo";

export const metadata: Metadata = {
  title: { absolute: "Conferai: Classificação e Simulação com a base legal à vista" },
  description:
    "Classificação, Simulação de CBS, IBS e Imposto Seletivo e tabelas oficiais da Reforma Tributária para contadores, com a base legal e a Versão das tabelas em cada resultado. Plano Gratuito sem cartão.",
};

// O que o produto entrega hoje, agrupado pela tarefa do contador (PRODUCT.md, Tarefas principais).
const trilha = [
  {
    titulo: "A carteira organizada",
    itens: [
      "Empresa atendida pelo CNPJ, dados públicos preenchidos.",
      "Planilha CSV ou XLSX importada, com relatório por linha.",
      "Itens filtrados por estado da Classificação.",
    ],
  },
  {
    titulo: "Classificação com a fonte",
    itens: [
      "Regra da tabela quando ela decide; senão, IA com a LC 214/2025.",
      "Classificar todos de uma vez, em segundo plano.",
      "Confirmar, corrigir e reabrir, com histórico.",
    ],
  },
  {
    titulo: "Simulação para o cliente",
    itens: [
      "CBS, IBS e IS pelo motor da calculadora da Receita.",
      "PDF, XLSX e CSV com a base legal.",
      "Simples Nacional, com o aviso do que não cobre.",
    ],
  },
  {
    titulo: "Tabelas oficiais em dia",
    itens: [
      "Sincronização diária com a Receita.",
      "Duas Versões das tabelas comparadas.",
      "O que valia numa data passada.",
    ],
  },
] as const;

const limites = [
  "Confiança baixa fica a revisar.",
  "Simulação com Item não confirmado avisa.",
  "Simples Nacional diz o que não cobre.",
  "Tabelas desatualizadas ganham faixa de aviso.",
] as const;

const estados = [
  { estado: "sugerida", texto: "Proposta pela regra da tabela ou pela IA." },
  { estado: "aRevisar", texto: "Confiança baixa ou sem validação." },
  { estado: "confirmada", texto: "Só você confirma, com data registrada." },
] as const;

const emBreve = [
  {
    titulo: "Simulador da Reforma",
    texto: "A transição ano a ano até 2033, Cenários e a projeção da Empresa atendida.",
  },
  {
    titulo: "Auditoria de NF-e e NFS-e",
    texto: "O XML conferido contra a Classificação confirmada e a Simulação.",
  },
  { titulo: "API tributária", texto: "Classificação e Simulação para ERPs, com chave e sandbox." },
  {
    titulo: "App iOS e Android",
    texto: "Consultar, confirmar Classificações e simular sem internet.",
  },
] as const;

export default function Home() {
  return (
    <>
      <CabecalhoPublico />
      <main id="conteudo">
        <section aria-labelledby="titulo-hero" className="contentor">
          <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-12 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-6">
              <h1 id="titulo-hero" className="texto-display min-w-0">
                Todo resultado mostra de onde veio.
              </h1>
              <p className="max-w-[44ch] text-lg">
                Classificação, Simulação e tabelas oficiais da Reforma Tributária para contadores.
                Cada CBS, IBS e Imposto Seletivo vem com a base legal e a Versão das tabelas que o
                gerou.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
                <Botao href="/precos" variante="terciario">
                  Ver os preços
                </Botao>
              </div>
              <p className="texto-legenda text-grafite">
                Sem cartão: 1 Empresa atendida, 20 Classificações e 20 Simulações por mês.
              </p>
            </div>
            <figure className="flex min-w-0 flex-col gap-3 bg-estado-confirmada-fundo p-4 sm:p-10">
              <Documento fase={2} />
              <figcaption className="texto-legenda">
                Classificação real do NCM 0401.10.10 na tabela oficial V0073 da Receita, de
                09/11/2026.
              </figcaption>
            </figure>
          </div>
        </section>

        <DocumentoVivo />

        <section aria-labelledby="titulo-trilha" className="border-t border-divisor py-16">
          <div className="contentor flex flex-col gap-10">
            <h2 id="titulo-trilha" className="texto-titulo-pagina">
              Da planilha do cliente ao PDF, numa trilha só.
            </h2>
            <ul>
              {trilha.map((g) => (
                <li
                  key={g.titulo}
                  className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-divisor py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 lg:py-16"
                >
                  <h3 className="texto-titulo-secao">{g.titulo}</h3>
                  <ul className="flex max-w-[64ch] flex-col gap-3">
                    {g.itens.map((t) => (
                      <li key={t} className="texto-corpo grid grid-cols-[1rem_minmax(0,1fr)] gap-2">
                        <span aria-hidden="true" className="mt-[0.7em] block h-0.5 w-3 bg-tinta" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-versoes" className="bg-acao-fundo py-16 text-acao-texto">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-4">
              <h2 id="titulo-versoes" className="texto-titulo-pagina">
                Quando a Receita muda as tabelas, você fica sabendo.
              </h2>
              <p className="texto-corpo max-w-[52ch]">
                Sincronização diária. Se uma nova Versão mudar Itens que você confirmou, chega um
                aviso com a lista, e a Classificação continua confirmada até você decidir.
              </p>
            </div>
            <figure className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-col gap-2 bg-papel p-6 text-tinta">
                <p className="texto-rotulo text-grafite">Central de avisos, não lido</p>
                <p className="texto-titulo-bloco">
                  A Versão 01 das tabelas afeta 2 Itens confirmados
                </p>
                <p className="texto-tabela">
                  Em 1 Empresa atendida. A Classificação continua confirmada até você agir.
                </p>
              </div>
              <figcaption className="texto-legenda">
                Exemplo de aviso, com números de preenchimento.
              </figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="titulo-limites" className="bg-estado-a-revisar-fundo py-16">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col gap-4">
              <h2 id="titulo-limites" className="texto-titulo-pagina">
                O que não sabe, o Conferai diz.
              </h2>
              <p className="texto-corpo max-w-[44ch]">
                Sugerida não se passa por confirmada. A responsabilidade é do profissional, e a tela
                mostra o que ele precisa para decidir.
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-8 bg-papel p-6 sm:p-8">
              <ul className="flex flex-col gap-3">
                {limites.map((t) => (
                  <li
                    key={t}
                    className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center"
                  >
                    <span className="self-start">
                      <Selo estado="aRevisar" />
                    </span>
                    <p className="texto-corpo">{t}</p>
                  </li>
                ))}
              </ul>
              <ul className="border-t border-borda pt-4">
                {estados.map((e) => (
                  <li
                    key={e.estado}
                    className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 py-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6"
                  >
                    <span className="self-start sm:self-center">
                      <SeloComMoldura estado={e.estado} />
                    </span>
                    <p className="texto-corpo">{e.texto}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-em-breve" className="border-t border-divisor py-16">
          <div className="contentor flex flex-col gap-8">
            <h2 id="titulo-em-breve" className="texto-titulo-pagina">
              Em desenvolvimento
            </h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-16 sm:grid-cols-2">
              {emBreve.map((e) => (
                <li key={e.titulo} className="flex flex-col gap-1 border-t border-divisor py-6">
                  <h3 className="texto-titulo-bloco">{e.titulo}</h3>
                  <p className="texto-corpo text-grafite">{e.texto}</p>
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
                1 Empresa atendida, 20 Classificações e 20 Simulações por mês, sem cartão. O Pro
                custa R$ 99 por mês, com Empresas atendidas e Simulações ilimitadas e 1.000
                Classificações por mês.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:justify-self-end">
              <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
              <Botao href="/precos" variante="terciario">
                Comparar os Planos
              </Botao>
            </div>
          </div>
        </section>
      </main>
      <RodapePublico />
    </>
  );
}
