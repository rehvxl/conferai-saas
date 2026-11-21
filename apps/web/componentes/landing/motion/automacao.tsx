"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import { Botao } from "../../botao";
import { Selo } from "../../selo";
import { VERSAO } from "./dados";

// Protótipo C, "O que o Conferai faz por você": uma manhã no escritório. A rolagem avança o relógio e o
// registro mostra o que o sistema fez sozinho (tabelas, comparação de Versões, avisos, importação, Classificar
// todos, PDF); ao lado, o painel da carteira muda com cada evento. Depois, o trabalho manual que deixa de
// existir. As capacidades são as da onda 1; números e horários são de exemplo. Movimento reduzido: tudo pronto.

type Evento = {
  hora: string;
  quem: "conferai" | "voce";
  titulo: string;
  detalhe: string;
};

const EVENTOS: Evento[] = [
  {
    hora: "06:00",
    quem: "conferai",
    titulo: "Sincronizou as tabelas oficiais da Receita",
    detalhe: `Versão ${VERSAO.codigo}, de ${VERSAO.data}. Nada a fazer da sua parte.`,
  },
  {
    hora: "06:01",
    quem: "conferai",
    titulo: "Comparou com a Versão anterior",
    detalhe: "Achou os cClassTrib que mudaram e os Itens da carteira que eles atingem.",
  },
  {
    hora: "06:02",
    quem: "conferai",
    titulo: "Avisou: 2 Itens confirmados foram afetados",
    detalhe:
      "Na central de avisos, com a lista. A Classificação segue confirmada até você decidir.",
  },
  {
    hora: "07:40",
    quem: "conferai",
    titulo: "Importou a planilha de um cliente",
    detalhe: "248 linhas lidas, 3 recusadas com o motivo, em CSV para corrigir.",
  },
  {
    hora: "07:41",
    quem: "conferai",
    titulo: "Classificou todos os Itens em segundo plano",
    detalhe: "Cada um com CST, cClassTrib, base legal e Versão das tabelas.",
  },
  {
    hora: "08:30",
    quem: "voce",
    titulo: "Você abre o painel e revisa só o que precisa",
    detalhe: "Confirma o que concorda, corrige o resto. O histórico registra quem e quando.",
  },
  {
    hora: "09:05",
    quem: "conferai",
    titulo: "Gerou o PDF da Simulação para o cliente",
    detalhe: "CBS, IBS e Imposto Seletivo com a memória de cálculo e a base legal.",
  },
];

// Estado do painel depois de cada evento (exemplo).
const PAINEL = [
  { itens: 0, sugeridas: 0, revisar: 0, confirmadas: 0, avisos: 0 },
  { itens: 0, sugeridas: 0, revisar: 0, confirmadas: 0, avisos: 0 },
  { itens: 0, sugeridas: 0, revisar: 0, confirmadas: 0, avisos: 0 },
  { itens: 0, sugeridas: 0, revisar: 0, confirmadas: 0, avisos: 1 },
  { itens: 245, sugeridas: 0, revisar: 0, confirmadas: 0, avisos: 1 },
  { itens: 245, sugeridas: 213, revisar: 32, confirmadas: 0, avisos: 1 },
  { itens: 245, sugeridas: 41, revisar: 18, confirmadas: 186, avisos: 0 },
  { itens: 245, sugeridas: 41, revisar: 18, confirmadas: 186, avisos: 0 },
] as const;

const FINAL = PAINEL[PAINEL.length - 1] as (typeof PAINEL)[number];

const MANUAL = [
  "Procurar o NCM na tabela da Receita",
  "Achar o CST e o cClassTrib que valem",
  "Conferir o artigo da LC 214/2025",
  "Anotar a Versão das tabelas usada",
  "Repetir para cada Item de cada cliente",
  "Voltar a tudo quando a Receita publica outra Versão",
] as const;

const Contador = ({
  campo,
  rotulo,
  estado,
}: {
  campo: keyof (typeof PAINEL)[number];
  rotulo: string;
  estado?: "sugerida" | "aRevisar" | "confirmada";
}) => (
  <div className="flex items-baseline justify-between gap-4 border-t border-divisor py-3">
    <dt className="flex items-center gap-2">
      {estado ? (
        <Selo estado={estado} />
      ) : (
        <span className="texto-rotulo text-grafite">{rotulo}</span>
      )}
    </dt>
    <dd className="m-contador texto-numero-grande" data-campo={campo}>
      {FINAL[campo]}
    </dd>
  </div>
);

export const Automacao = () => {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    raiz.current?.setAttribute("data-motion", "on");
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const eventos = gsap.utils.toArray<HTMLElement>(".a-evento");
      const contadores = gsap.utils.toArray<HTMLElement>(".m-contador");
      const relogio = document.querySelector<HTMLElement>(".a-relogio");
      const valores: Record<string, number> = Object.fromEntries(
        contadores.map((c) => [c.dataset.campo, 0]),
      );
      const mostrar = (i: number) => {
        const alvo = PAINEL[i + 1] ?? PAINEL[0];
        for (const c of contadores) {
          const campo = c.dataset.campo as keyof (typeof PAINEL)[number];
          gsap.to(valores, {
            [campo]: alvo[campo],
            duration: 0.6,
            ease: "power3.out",
            overwrite: "auto",
            onUpdate: () => {
              c.textContent = String(Math.round(valores[campo] ?? 0));
            },
          });
        }
        if (relogio) relogio.textContent = i < 0 ? "05:59" : (EVENTOS[i]?.hora ?? "");
      };
      gsap.set(eventos, { opacity: 0.18 });
      for (const c of contadores) c.textContent = "0";
      mostrar(-1);

      // Cena presa: cada trecho da rolagem acende um evento e atualiza o painel; para trás, desfaz.
      eventos.forEach((e, i) => {
        ScrollTrigger.create({
          trigger: ".a-cena",
          start: () => `top+=${(i / EVENTOS.length) * innerHeight * 3.2} top`,
          end: () => `top+=${((i + 1) / EVENTOS.length) * innerHeight * 3.2} top`,
          onEnter: () => {
            gsap.to(e, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" });
            mostrar(i);
          },
          onLeaveBack: () => {
            gsap.to(e, { opacity: 0.18, duration: 0.3 });
            mostrar(i - 1);
          },
        });
      });
      ScrollTrigger.create({ trigger: ".a-cena", start: "top top", end: "+=320%", pin: true });
      gsap.fromTo(
        ".a-progresso",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: ".a-cena", start: "top top", end: "+=320%", scrub: true },
        },
      );

      // O trabalho manual some, linha a linha, e dá lugar ao que fica com você.
      gsap
        .timeline({
          scrollTrigger: { trigger: ".a-manual", start: "top 70%", end: "bottom 60%", scrub: 1 },
        })
        .to(".a-tarefa-risco", { scaleX: 1, stagger: 0.15, ease: "none" })
        .to(".a-tarefa", { opacity: 0.35, stagger: 0.15 }, 0.1)
        .from(".a-fica", { opacity: 0, y: 24 }, 0.6);
    }, raiz);

    return () => {
      ctx.revert();
      raiz.current?.removeAttribute("data-motion");
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={raiz} className="m-raiz">
      <section className="contentor flex min-h-[70svh] flex-col justify-center gap-6 py-16">
        <h1 className="texto-display max-w-[22ch]">
          Enquanto você atende o cliente, o Conferai adianta o resto.
        </h1>
        <p className="max-w-[52ch] text-lg">
          Tabelas da Receita em dia, Versões comparadas, Itens classificados em lote com a base
          legal e avisos quando algo muda. Você só decide. Role para ver uma manhã.
        </p>
      </section>

      <section className="a-cena relative bg-painel">
        <span
          aria-hidden="true"
          className="a-progresso absolute top-0 left-0 h-1 w-full origin-left bg-nota"
        />
        <div className="contentor grid min-h-svh grid-cols-[minmax(0,1fr)] content-center gap-10 py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-6">
            <p className="flex items-baseline gap-3">
              <span className="texto-rotulo text-grafite">Hoje</span>
              <span className="a-relogio font-mono text-3xl font-medium tabular-nums">09:05</span>
            </p>
            <ol className="flex flex-col gap-1">
              {EVENTOS.map((e) => (
                <li
                  key={e.hora + e.titulo}
                  className="a-evento grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 border-t border-divisor py-3"
                >
                  <span className="texto-codigo text-grafite">{e.hora}</span>
                  <span className="flex flex-col gap-0.5">
                    <span className="texto-titulo-bloco">
                      {e.titulo}
                      {e.quem === "voce" && (
                        <span className="texto-rotulo ml-2 text-nota">você</span>
                      )}
                    </span>
                    <span className="texto-legenda text-grafite">{e.detalhe}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex min-w-0 flex-col gap-3 self-center bg-papel p-6 sm:p-8">
            <p className="texto-titulo-bloco">Carteira, Empresa atendida de exemplo</p>
            <dl>
              <Contador campo="itens" rotulo="Itens no catálogo" />
              <Contador campo="sugeridas" rotulo="Sugeridas" estado="sugerida" />
              <Contador campo="revisar" rotulo="A revisar" estado="aRevisar" />
              <Contador campo="confirmadas" rotulo="Confirmadas" estado="confirmada" />
              <Contador campo="avisos" rotulo="Avisos não lidos" />
            </dl>
            <p className="texto-legenda text-grafite">Números e horários de exemplo.</p>
          </div>
        </div>
      </section>

      <section className="a-manual contentor grid grid-cols-[minmax(0,1fr)] gap-10 py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <h2 className="texto-titulo-pagina">O que deixa de ser seu trabalho.</h2>
        <div className="flex flex-col gap-8">
          <ul className="flex flex-col">
            {MANUAL.map((t) => (
              <li key={t} className="a-tarefa relative border-t border-divisor py-3 texto-corpo">
                <span className="relative">
                  {t}
                  <span
                    aria-hidden="true"
                    className="a-tarefa-risco absolute top-1/2 left-0 h-0.5 w-full origin-left scale-x-0 bg-tinta"
                  />
                </span>
              </li>
            ))}
          </ul>
          <div className="a-fica flex flex-col gap-2 bg-estado-confirmada-fundo p-6">
            <p className="texto-titulo-bloco">O que fica com você</p>
            <p className="texto-corpo">
              Decidir. Ler a base legal que o Conferai mostra, confirmar ou corrigir, e explicar ao
              cliente com o PDF na mão.
            </p>
          </div>
        </div>
      </section>

      <section className="contentor flex min-h-[50svh] flex-col items-start justify-center gap-6 py-16">
        <h2 className="texto-titulo-pagina">Fim do protótipo C.</h2>
        <Botao href="/prototipos/motion" variante="secundario">
          Voltar aos protótipos de motion
        </Botao>
      </section>
    </div>
  );
};
