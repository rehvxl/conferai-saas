"use client";

import { useEffect, useRef, useState } from "react";
import { SeloComMoldura } from "../selo";

// "Documento vivo" da landing: o mesmo Item passa de sem Classificação a Sugerida e a Confirmada conforme a
// rolagem chega a cada passo. Os valores são reais (tabela oficial V0073 da Receita, regra do Conferai para o
// NCM 04011010); quem confirma e quando ficam genéricos, porque dependem de quem usa. Sem JavaScript, ou abaixo
// de 1024 px, cada passo mostra o seu próprio documento, parado, e nada depende de movimento.

export type Fase = 0 | 1 | 2;

const passos = [
  {
    titulo: "O Item entra sem Classificação.",
    texto:
      "Cadastrado na tela ou importado de uma planilha CSV ou XLSX, com relatório linha a linha do que entrou e do que foi recusado, e por quê.",
  },
  {
    titulo: "A tabela oficial sugere, com a fonte.",
    texto:
      "Este NCM tem uma só resposta na tabela da Receita, então a Classificação vem da regra, sem IA. Quando a tabela não decide, a IA sugere citando a base legal, e confiança baixa vai para a revisar.",
  },
  {
    titulo: "Você confirma, e fica registrado.",
    texto:
      "A confirmação é um ato seu, com quem e quando no histórico. Se uma nova Versão das tabelas mudar este Item, você recebe um aviso, e nada muda sem você.",
  },
] as const;

// Fundo da faixa por passo: neutro, a cor da Sugerida e a da Confirmada (cada cor diz o estado do Item).
const fundoDaFase = ["bg-painel", "bg-estado-sugerida-fundo", "bg-estado-confirmada-fundo"];

const Linha = ({ rotulo, children }: { rotulo: string; children: React.ReactNode }) => (
  <>
    <dt className="texto-rotulo text-grafite">{rotulo}</dt>
    <dd className="texto-tabela min-w-0">{children}</dd>
  </>
);

// `animar`: o carimbo da Confirmada bate ao chegar ao passo; no hero ele já está lá.
export const Documento = ({ fase, animar = false }: { fase: Fase; animar?: boolean }) => (
  <div className="flex min-w-0 flex-col gap-6 bg-papel p-6 sm:p-8">
    <div className="flex flex-col gap-1">
      <p className="texto-titulo-bloco">Leite UHT</p>
      <p className="texto-codigo text-grafite">
        NCM <span className="whitespace-nowrap">0401.10.10</span>, UN
      </p>
    </div>
    {fase === 0 ? (
      <p className="texto-tabela text-grafite">Sem Classificação.</p>
    ) : (
      <div className="flex min-w-0 flex-col gap-3">
        <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
          <Linha rotulo="CST e cClassTrib">
            <code className="texto-codigo">200, 200003</code>
          </Linha>
          <Linha rotulo="Descrição">
            Vendas de produtos destinados à alimentação humana (Anexo I)
          </Linha>
          <Linha rotulo="Base legal">
            <span className="text-nota underline underline-offset-2">LC 214/2025, art. 125</span>
          </Linha>
          <Linha rotulo="Versão das tabelas">
            <code className="texto-codigo">V0073, 09/11/2026</code>
          </Linha>
          <Linha rotulo="Origem">Regra da tabela</Linha>
          <Linha rotulo="Estado">
            <span
              key={fase}
              className={fase === 2 && animar ? "carimbo-entra inline-block" : "inline-block"}
            >
              <SeloComMoldura estado={fase === 2 ? "confirmada" : "sugerida"} />
            </span>
          </Linha>
          {fase === 2 && <Linha rotulo="Confirmada por">Você, com data e hora</Linha>}
        </dl>
      </div>
    )}
  </div>
);

export const DocumentoVivo = () => {
  const [fase, setFase] = useState<Fase>(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    // O passo que cruza o meio da janela é o ativo.
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas)
          if (e.isIntersecting) setFase(Number((e.target as HTMLElement).dataset.fase) as Fase);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const r of refs.current) if (r) observador.observe(r);
    return () => observador.disconnect();
  }, []);

  return (
    <section
      aria-labelledby="titulo-documento-vivo"
      className={`faixa-fase ${fundoDaFase[fase]} border-t border-divisor`}
    >
      <div className="contentor grid grid-cols-[minmax(0,1fr)] gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="flex min-w-0 flex-col">
          <h2 id="titulo-documento-vivo" className="texto-titulo-pagina">
            Do Item à Classificação confirmada.
          </h2>
          <ol className="mt-6">
            {passos.map((p, i) => (
              <li
                key={p.titulo}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-fase={i}
                className="flex flex-col gap-4 border-t border-borda py-10 lg:min-h-[60svh] lg:justify-center"
              >
                <h3 className="texto-titulo-secao">{p.titulo}</h3>
                <p className="texto-corpo max-w-[48ch]">{p.texto}</p>
                <div className="lg:hidden">
                  <Documento fase={i as Fase} />
                </div>
              </li>
            ))}
          </ol>
          <p className="texto-legenda text-grafite lg:hidden">
            Valores reais da tabela oficial V0073 da Receita, de 09/11/2026, para o NCM 0401.10.10.
          </p>
        </div>
        <figure className="hidden min-w-0 lg:block">
          <div className="sticky top-24 flex flex-col gap-3">
            <Documento fase={fase} animar />
            <figcaption className="texto-legenda text-grafite">
              Valores reais da tabela oficial V0073 da Receita, de 09/11/2026, para o NCM
              0401.10.10.
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
};
