import type { Metadata } from "next";
import { Botao } from "../../../componentes/botao";
import { CabecalhoPublico } from "../../../componentes/cabecalho-publico";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { RodapePublico } from "../../../componentes/rodape-publico";
import { SimuladorPublico } from "../../../componentes/telas/simulador-publico";
import { listarVersoes } from "../../../dominio/fonte";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = {
  // Protótipo (Simulador público, onda 2; API, onda 3): no ar para revisão, fora da busca até existir.
  robots: { index: false },
  title: "Simulador da Reforma",
  description:
    "Veja a transição de CBS e IBS ano a ano, de 2026 a 2033, sem cadastro. Você escolhe o enquadramento; nada é guardado.",
};

const aqui = [
  "Até três linhas de valor",
  "CBS e IBS de 2026 a 2033, em tabela e gráfico",
  "A Versão das tabelas e as premissas",
];
const comConta = [
  "Memória de cálculo e base legal por Item",
  "Classificação sugerida, com a base legal",
  "Empresas atendidas, Cenários e Projeção",
  "PDF com o nome do escritório, e planilha",
];

const Lista = ({ titulo, itens }: { titulo: string; itens: string[] }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <h3 className="texto-titulo-bloco">{titulo}</h3>
    <ul>
      {itens.map((i) => (
        <li key={i} className="texto-corpo border-t border-divisor py-3">
          {i}
        </li>
      ))}
    </ul>
  </div>
);

export default async function Simulador({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const [vigente] = await listarVersoes();
  return (
    <>
      <ControlesPrototipo
        base="/simulador"
        params={query}
        estados={[
          "completo",
          { valor: "resultado", rotulo: "Com resultado" },
          "carregando",
          { valor: "erro-motor", rotulo: "Erro do motor" },
          { valor: "limite", rotulo: "Limite por hora" },
        ]}
      />
      <CabecalhoPublico atual="simulador" />
      <main id="conteudo">
        <SimuladorPublico
          versao={{ id: vigente?.id ?? "", data: vigente?.data ?? "" }}
          estado={simulado(query)}
        />
        <section aria-labelledby="titulo-limites" className="border-t border-divisor py-12">
          <div className="contentor flex flex-col gap-8">
            <h2 id="titulo-limites" className="texto-titulo-pagina">
              O que esta página não inclui
            </h2>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2 lg:gap-16">
              <Lista titulo="Nesta página" itens={aqui} />
              <Lista titulo="Com Conta" itens={comConta} />
            </div>
            <p className="texto-legenda max-w-prose text-grafite">
              Dez Simulações por hora em cada navegador. Nada do que você digita é guardado.
            </p>
          </div>
        </section>
        <section aria-labelledby="titulo-cadastro" className="bg-painel py-12">
          <div className="contentor grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <h2 id="titulo-cadastro" className="texto-titulo-pagina">
              Comece pelo Plano Gratuito.
            </h2>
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
