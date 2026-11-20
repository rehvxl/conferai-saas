import type { Metadata } from "next";
import { Botao } from "../../../componentes/botao";
import { CabecalhoPublico } from "../../../componentes/cabecalho-publico";
import { RodapePublico } from "../../../componentes/rodape-publico";

export const metadata: Metadata = {
  title: "Preços",
  description:
    "Plano Gratuito sem cartão, com 1 Empresa atendida, 20 Classificações e 20 Simulações por mês. Plano Pro a R$ 99 por mês, sem plano anual.",
};

// Número em mono tabular à direita; texto (Inclui, Não inclui) na fonte da interface.
const Linha = ({
  rotulo,
  numero,
  children,
}: {
  rotulo: string;
  numero?: boolean;
  children: React.ReactNode;
}) => (
  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-t border-divisor py-4">
    <dt className="texto-corpo">{rotulo}</dt>
    <dd className={`${numero ? "texto-numero" : "texto-corpo"} text-right`}>{children}</dd>
  </div>
);

// Preço: mono tabular no maior passo da escala (2,4 rem), o preço é o único número grande da página.
const Preco = ({ valor, resto }: { valor: string; resto: string }) => (
  <p className="flex flex-wrap items-baseline gap-x-2">
    <span className="font-mono text-3xl font-medium tabular-nums">{valor}</span>
    <span className="texto-corpo text-grafite">{resto}</span>
  </p>
);

// O que vale nos dois Planos (o que muda entre eles são os limites, acima).
const nosDois = [
  "Classificação pela regra da tabela oficial e pela IA, com a base legal e a Versão das tabelas.",
  "Importação de planilha CSV ou XLSX e Classificar todos em segundo plano.",
  "Simulação de CBS, IBS e Imposto Seletivo, com PDF, XLSX e CSV para o cliente.",
  "Tabelas oficiais sincronizadas todo dia e aviso quando uma nova Versão afeta Itens confirmados.",
  "Exportação dos seus dados e exclusão da Conta quando quiser.",
] as const;

const perguntas = [
  {
    pergunta: "O que conta no limite do Gratuito?",
    resposta:
      "Classificações e Simulações do mês, inclusive sem Empresa atendida. As arquivadas também contam.",
  },
  {
    pergunta: "De onde vêm as tabelas?",
    resposta:
      "Das soluções públicas da Receita Federal, em Versões datadas que ficam registradas em cada resultado.",
  },
  {
    pergunta: "O Conferai garante a Classificação?",
    resposta:
      "Não. A Classificação é uma sugestão com a base legal à vista. Confirmar e responder por ela é do profissional.",
  },
];

export default function Precos() {
  return (
    <>
      <CabecalhoPublico atual="precos" />
      <main id="conteudo">
        <section aria-labelledby="titulo-planos" className="contentor pt-12 pb-16">
          <div className="flex flex-col gap-4">
            <h1 id="titulo-planos" className="texto-display">
              Comece no Gratuito, assine o Pro depois.
            </h1>
            <p className="max-w-[48ch] text-lg">Não há teste do Pro nem plano anual.</p>
          </div>
        </section>

        <section aria-label="Planos" className="contentor py-16">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-2 md:gap-16">
            <section aria-labelledby="plano-gratuito" className="flex min-w-0 flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 id="plano-gratuito" className="texto-titulo-pagina">
                  Plano Gratuito
                </h2>
                <Preco valor="R$ 0" resto="sem cartão" />
              </div>
              <dl>
                <Linha rotulo="Empresas atendidas" numero>
                  1
                </Linha>
                <Linha rotulo="Classificações por mês" numero>
                  20
                </Linha>
                <Linha rotulo="Simulações por mês" numero>
                  20
                </Linha>
                <Linha rotulo="Histórico de Versões das tabelas">Não inclui</Linha>
                <Linha rotulo="Auditoria">Não inclui</Linha>
                <div className="border-t border-divisor" />
              </dl>
              <div>
                <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
              </div>
            </section>
            <section
              aria-labelledby="plano-pro"
              className="flex min-w-0 flex-col gap-6 border-t border-divisor pt-12 md:border-t-0 md:pt-0"
            >
              <div className="flex flex-col gap-2">
                <h2 id="plano-pro" className="texto-titulo-pagina">
                  Plano Pro
                </h2>
                <Preco valor="R$ 99" resto="por mês, no cartão" />
              </div>
              <dl>
                <Linha rotulo="Empresas atendidas">Ilimitadas</Linha>
                <Linha rotulo="Classificações por mês">
                  <span className="texto-numero">1.000</span> com IA
                </Linha>
                <Linha rotulo="Simulações por mês">Ilimitadas</Linha>
                <Linha rotulo="Histórico de Versões das tabelas">Completo</Linha>
                <Linha rotulo="Auditoria">Inclui, em desenvolvimento</Linha>
                <div className="border-t border-divisor" />
              </dl>
              <div>
                <Botao href="/cadastro" variante="secundario">
                  Criar Conta e assinar o Pro
                </Botao>
              </div>
            </section>
          </div>
        </section>

        <section aria-labelledby="titulo-nos-dois" className="bg-estado-confirmada-fundo py-16">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
            <h2 id="titulo-nos-dois" className="texto-titulo-pagina">
              Nos dois Planos
            </h2>
            <ul className="flex flex-col gap-3 bg-papel p-6 sm:p-8">
              {nosDois.map((t) => (
                <li key={t} className="texto-corpo grid grid-cols-[1rem_minmax(0,1fr)] gap-2">
                  <span aria-hidden="true" className="mt-[0.7em] block h-0.5 w-3 bg-tinta" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-perguntas" className="border-t border-divisor py-16">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
            <h2 id="titulo-perguntas" className="texto-titulo-pagina">
              Perguntas sobre os Planos
            </h2>
            <ul>
              {perguntas.map((p) => (
                <li key={p.pergunta} className="flex flex-col gap-2 border-t border-divisor py-6">
                  <h3 className="texto-titulo-bloco">{p.pergunta}</h3>
                  <p className="texto-corpo max-w-[60ch]">{p.resposta}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-fecho" className="bg-painel py-12">
          <div className="contentor flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <h2 id="titulo-fecho" className="texto-titulo-pagina">
              Comece pelo Plano Gratuito.
            </h2>
            <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
          </div>
        </section>
      </main>
      <RodapePublico />
    </>
  );
}
