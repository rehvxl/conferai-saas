"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { useEffect, useRef, useState } from "react";
import { Botao } from "../../botao";
import { Selo, SeloComMoldura } from "../../selo";
import { ESTEIRA, LEITE, VERSAO } from "./dados";
import { BaseLegal } from "./nota";

// Protótipo A, "Coreografia editorial": GSAP + ScrollTrigger + SplitText + Lenis. Uma abertura (título por
// linha, filete, dígitos que rolam até o cClassTrib, selo de estado), a cena presa à rolagem que leva o Item de sem
// Classificação a Confirmada e ao aviso de nova Versão, e a esteira de códigos reais. Movimento reduzido:
// tudo aparece pronto, sem Lenis.

const ALGARISMOS = [..."0123456789"];

const Digitos = ({ valor }: { valor: string }) => {
  const casas = [...valor].map((d, i) => ({ d, id: `casa-${i}` }));
  return (
    <span className="texto-codigo inline-flex">
      <span className="sr-only">{valor}</span>
      {casas.map((c) => (
        <span
          key={c.id}
          aria-hidden="true"
          className="m-digito inline-block h-[1.5em] overflow-hidden"
        >
          <span
            className="m-coluna flex flex-col"
            data-digito={c.d}
            style={{ transform: `translateY(-${Number(c.d) * 10}%)` }}
          >
            {ALGARISMOS.map((n) => (
              <span key={n} className="h-[1.5em]">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
};

const Rastreabilidade = ({ prefixo }: { prefixo: string }) => (
  <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
    {(
      [
        [
          "CST e cClassTrib",
          <code key="c" className="texto-codigo">{`${LEITE.cst}, ${LEITE.cClassTrib}`}</code>,
        ],
        ["Descrição", LEITE.descricaoTabela],
        ["Base legal", <BaseLegal key="b" />],
        [
          "Versão das tabelas",
          <code key="v" className="texto-codigo">{`${VERSAO.codigo}, ${VERSAO.data}`}</code>,
        ],
        ["Origem", "Regra da tabela"],
      ] as const
    ).map(([r, v]) => (
      <div key={r} className={`${prefixo} contents`}>
        <dt className="texto-rotulo text-grafite">{r}</dt>
        <dd className="texto-tabela min-w-0">{v}</dd>
      </div>
    ))}
  </dl>
);

const passos = [
  ["O Item entra sem Classificação.", "Da tela ou de uma planilha, com relatório por linha."],
  ["A tabela oficial sugere, com a fonte.", "Resposta única na tabela: a regra decide, sem IA."],
  ["Você confirma, e fica registrado.", "Quem e quando, no histórico. Só você confirma."],
  [
    "A Receita muda as tabelas. Você fica sabendo.",
    "O aviso chega; a Classificação segue confirmada até você agir.",
  ],
] as const;

const PALETAS = [
  ["atual", "Atual"],
  ["nota-forte", "Nota forte"],
  ["tijolo", "Tijolo"],
  ["contraste", "Contraste"],
] as const;
type Paleta = (typeof PALETAS)[number][0];

export const Editorial = () => {
  const raiz = useRef<HTMLDivElement>(null);
  const [paleta, setPaleta] = useState<Paleta>("atual");

  // biome-ignore lint/correctness/useExhaustiveDependencies: refaz a cena quando a paleta muda, porque as cores das fases são lidas na montagem
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Sem esta marca (sem JS ou com movimento reduzido), a página fica no estado final, parada (motion.css).
    raiz.current?.setAttribute("data-motion", "on");
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const cor = (v: string) =>
      getComputedStyle(raiz.current as HTMLElement)
        .getPropertyValue(v)
        .trim();

    const ctx = gsap.context(() => {
      // Abertura: uma vez só.
      const titulo = SplitText.create(".m-titulo", { type: "lines", mask: "lines" });
      const abertura = gsap.timeline({ defaults: { ease: "expo.out" } });
      abertura
        .from(titulo.lines, { yPercent: 110, duration: 1, stagger: 0.12 })
        .from(".m-sub, .m-acoes", { opacity: 0, y: 16, duration: 0.7, stagger: 0.1 }, "-=0.6")
        .from(
          ".m-hero .m-filete",
          { scaleX: 0, transformOrigin: "left center", duration: 0.7 },
          "-=0.5",
        )
        .from(".m-hero .m-l", { opacity: 0, x: -10, duration: 0.5, stagger: 0.06 }, "-=0.4")
        .add(() => {
          for (const c of gsap.utils.toArray<HTMLElement>(".m-hero .m-coluna"))
            gsap.fromTo(
              c,
              { y: 0, yPercent: 0 },
              {
                yPercent: -Number(c.dataset.digito) * 10,
                duration: 1.1,
                ease: "power4.out",
                delay: Math.random() * 0.25,
              },
            );
        }, "-=0.3")
        .from(
          ".m-hero .m-selo",
          { opacity: 0, scale: 0.96, duration: 0.4, ease: "power3.out" },
          "+=0.6",
        );

      // Cena presa: a rolagem dirige o Item pelos quatro passos, para frente e para trás.
      const cena = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".m-cena", start: "top top", end: "+=320%", pin: true, scrub: 1 },
      });
      gsap.set(".m-passo:not(:first-child)", { opacity: 0, y: 24 });
      gsap.set(
        ".m-cena .m-l, .m-cena .m-sugerida, .m-cena .m-confirmada, .m-cena .m-por, .m-aviso",
        { opacity: 0 },
      );
      gsap.set(".m-cena .m-filete", { scaleX: 0, transformOrigin: "left center" });
      gsap.set(".m-aviso", { y: -40 });
      const troca = (de: number, para: number) =>
        cena
          .to(`.m-passo:nth-child(${de})`, { opacity: 0, y: -24, duration: 0.4 })
          .to(`.m-passo:nth-child(${para})`, { opacity: 1, y: 0, duration: 0.4 });
      troca(1, 2)
        .to(".m-cena", { backgroundColor: cor("--m-fase-2"), duration: 0.6 }, "<")
        .to(".m-sem", { opacity: 0, duration: 0.2 }, "<")
        .to(".m-cena .m-filete", { scaleX: 1, duration: 0.3 }, "<")
        .to(".m-cena .m-l", { opacity: 1, stagger: 0.06, duration: 0.3 }, "<0.1")
        .to(".m-cena .m-sugerida", { opacity: 1, duration: 0.2 })
        .to({}, { duration: 0.4 });
      troca(2, 3)
        .to(".m-cena", { backgroundColor: cor("--m-fase-3"), duration: 0.6 }, "<")
        .to(".m-cena .m-sugerida", { opacity: 0, duration: 0.15 }, "<0.2")
        .fromTo(
          ".m-cena .m-confirmada",
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" },
        )
        .to(".m-cena .m-por", { opacity: 1, duration: 0.2 })
        .to({}, { duration: 0.4 });
      troca(3, 4)
        .to(".m-cena", { backgroundColor: cor("--m-fase-4"), duration: 0.6 }, "<")
        .to(".m-aviso", { opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.6)" }, "<0.2")
        .to({}, { duration: 0.5 });

      // Esteira: duas linhas de códigos reais que correm em sentidos opostos com a rolagem.
      gsap.to(".m-esteira-1", {
        xPercent: -30,
        scrollTrigger: { trigger: ".m-esteira", scrub: 1.5 },
      });
      gsap.fromTo(
        ".m-esteira-2",
        { xPercent: -30 },
        { xPercent: 0, scrollTrigger: { trigger: ".m-esteira", scrub: 1.5 } },
      );
    }, raiz);

    return () => {
      ctx.revert();
      raiz.current?.removeAttribute("data-motion");
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [paleta]);

  return (
    <div ref={raiz} className="m-raiz" data-paleta={paleta}>
      <fieldset className="fixed right-4 bottom-4 z-30 flex flex-wrap items-center gap-1 bg-elevada p-2 text-tinta shadow-[0_6px_16px_-4px_rgb(35_30_26/0.22),0_1px_3px_rgb(35_30_26/0.14)]">
        <legend className="sr-only">Paleta em teste</legend>
        <span aria-hidden="true" className="texto-rotulo px-2 text-grafite">
          Paleta
        </span>
        {PALETAS.map(([id, rotulo]) => (
          <label
            key={id}
            className="texto-rotulo cursor-pointer px-2 py-1 has-checked:bg-acao-fundo has-checked:text-acao-texto"
          >
            <input
              type="radio"
              name="paleta"
              value={id}
              checked={paleta === id}
              onChange={() => setPaleta(id)}
              className="sr-only"
            />
            {rotulo}
          </label>
        ))}
      </fieldset>
      <section className="m-hero">
        <div className="contentor grid min-h-[calc(100svh-4rem)] grid-cols-[minmax(0,1fr)] items-center gap-12 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-6">
            <h1 className="m-titulo texto-display">Todo resultado mostra de onde veio.</h1>
            <p className="m-sub max-w-[44ch] text-lg">
              Classificação, Simulação e tabelas oficiais da Reforma Tributária para contadores, com
              a base legal e a Versão das tabelas em cada resultado.
            </p>
            <div className="m-acoes flex flex-wrap gap-4">
              <Botao href="/cadastro">Começar no Plano Gratuito</Botao>
            </div>
          </div>
          <figure className="m-figura flex min-w-0 flex-col gap-3 p-4 sm:p-10">
            <div className="relative flex flex-col gap-6 bg-papel p-6 text-tinta sm:p-8">
              <div className="flex flex-col gap-1">
                <p className="texto-titulo-bloco">{LEITE.descricao}</p>
                <p className="texto-codigo text-grafite">NCM {LEITE.ncm}, UN</p>
              </div>
              <span aria-hidden="true" className="m-filete block h-0.5 w-16 bg-tinta" />
              <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
                <dt className="m-l texto-rotulo text-grafite">cClassTrib</dt>
                <dd className="m-l">
                  <Digitos valor={LEITE.cClassTrib} />
                </dd>
                <dt className="m-l texto-rotulo text-grafite">Base legal</dt>
                <dd className="m-l texto-tabela">
                  <BaseLegal />
                </dd>
                <dt className="m-l texto-rotulo text-grafite">Estado</dt>
                <dd className="m-l relative">
                  <span className="m-selo relative inline-block">
                    <SeloComMoldura estado="confirmada" />
                  </span>
                </dd>
              </dl>
            </div>
            <figcaption className="texto-legenda">
              Classificação real do NCM {LEITE.ncm}, tabela oficial {VERSAO.codigo} da Receita.
              Passe o mouse na base legal.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="m-cena">
        <div className="contentor grid min-h-svh grid-cols-[minmax(0,1fr)] items-center gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <ol className="m-passos relative grid gap-8">
            {passos.map(([t, d]) => (
              <li key={t} className="m-passo flex flex-col gap-3 self-center">
                <h2 className="texto-titulo-pagina">{t}</h2>
                <p className="texto-corpo max-w-[40ch]">{d}</p>
              </li>
            ))}
          </ol>
          <div className="relative flex min-w-0 flex-col gap-6 bg-papel p-6 sm:p-8">
            <div className="m-aviso absolute -top-6 right-6 left-6 z-10 flex flex-col gap-1 bg-acao-fundo p-4 text-acao-texto sm:left-auto sm:w-80">
              <p className="texto-rotulo">Central de avisos, não lido</p>
              <p className="texto-tabela">A Versão 01 afeta 2 Itens confirmados. Exemplo.</p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="texto-titulo-bloco">{LEITE.descricao}</p>
              <p className="texto-codigo text-grafite">NCM {LEITE.ncm}, UN</p>
            </div>
            <p className="m-sem texto-tabela text-grafite">Sem Classificação.</p>
            <span aria-hidden="true" className="m-filete block h-0.5 w-16 bg-tinta" />
            <Rastreabilidade prefixo="m-l" />
            <div className="flex items-center gap-6">
              <span className="texto-rotulo text-grafite">Estado</span>
              <span className="grid">
                <span className="m-sugerida col-start-1 row-start-1">
                  <SeloComMoldura estado="sugerida" />
                </span>
                <span className="m-confirmada col-start-1 row-start-1">
                  <SeloComMoldura estado="confirmada" />
                </span>
              </span>
              <span className="m-por texto-tabela">Confirmada por você, com data e hora</span>
            </div>
          </div>
        </div>
      </section>

      <section
        className="m-esteira flex flex-col gap-4 overflow-hidden border-y border-divisor py-12"
        aria-label="Códigos reais da tabela oficial"
      >
        {[1, 2].map((n) => (
          <div key={n} className={`m-esteira-${n} flex w-max gap-10 whitespace-nowrap`}>
            {[...ESTEIRA, ...ESTEIRA].map((t, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lista repetida de propósito
              <span key={i} className="texto-codigo inline-flex items-center gap-3 text-lg">
                <Selo estado={t.includes("200003") ? "sugerida" : "aRevisar"} />
                {t}
              </span>
            ))}
          </div>
        ))}
      </section>

      <section className="contentor flex min-h-[60svh] flex-col items-start justify-center gap-6 py-16">
        <h2 className="texto-titulo-pagina">Fim do protótipo A.</h2>
        <p className="texto-corpo max-w-[56ch]">
          Abertura coreografada, cena presa à rolagem e esteira de códigos reais. Volte ao índice
          para comparar com os outros.
        </p>
        <Botao href="/prototipos/motion" variante="secundario">
          Voltar aos protótipos de motion
        </Botao>
      </section>
    </div>
  );
};
