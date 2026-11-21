"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Logotipo } from "../../logotipo";
import "../caderno.css";
import { ART_125, PLANILHA, VERSAO } from "./dados";

// Landing v2, "Edição do dia": a página é a edição diária do Conferai, no idioma do caderno de economia
// (manchete, colunas com fio, olho, tabela de cotações) e do formulário contínuo zebrado (o caderno de
// Classificação). Motion com GSAP só na rolagem: o formulário se preenche preso à tela, as telas do painel se
// revelam e a edição extra risca o código antigo. A primeira página não anima: chega pronta, como impressa.
// Códigos e base legal reais (tabela V0073, corpus); Itens, horários e a Versão seguinte são de exemplo.
// Movimento reduzido ou sem JS: a edição aparece pronta.

const ESTADO_ROTULO = { regra: "Sugerida, regra", revisar: "A revisar" } as const;

const AGENDA = [
  ["06:00", "Tabelas da Receita sincronizadas", `Versão ${VERSAO.codigo}.`],
  ["06:01", "Versões comparadas", "Os cClassTrib que mudaram, cruzados com a sua carteira."],
  ["06:02", "Aviso enviado", "2 Itens confirmados afetados, na central de avisos."],
  ["07:41", "Classificar todos concluído", "248 Itens, cada um com a base legal."],
  ["09:05", "PDF da Simulação gerado", "CBS, IBS e IS com a memória de cálculo."],
] as const;

// `prototipo`: na rota de protótipos, o expediente leva de volta ao índice.
export const Caderno = ({ prototipo = false }: { prototipo?: boolean }) => {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.setAttribute("data-motion", "on");
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Caderno de Classificação: o formulário se preenche preso à rolagem; a barra mostra o Classificar todos.
      const linhas = gsap.utils.toArray<HTMLElement>(".c-form-linha");
      gsap.set(".c-form-valor, .c-form-estado", { opacity: 0 });
      gsap.set(".c-form-zebra", { scaleX: 0, transformOrigin: "left center" });
      const form = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: ".c-caderno",
          start: "top top",
          end: "+=110%",
          pin: true,
          scrub: 0.8,
        },
      });
      form.to(".c-barra", { scaleX: 1, duration: linhas.length + 1 }, 0);
      linhas.forEach((l, i) => {
        form
          .to(l.querySelectorAll(".c-form-zebra"), { scaleX: 1, duration: 0.3 }, i)
          .to(
            l.querySelectorAll(".c-form-valor"),
            { opacity: 1, stagger: 0.1, duration: 0.2 },
            i + 0.2,
          )
          .to(l.querySelectorAll(".c-form-estado"), { opacity: 1, duration: 0.2 }, i + 0.55);
      });
      form.to(".c-contagem", { opacity: 1, duration: 0.3 });

      // Fotos do painel: revelam de cima para baixo, como uma página saindo da impressora.
      for (const f of gsap.utils.toArray<HTMLElement>(".c-foto-quadro"))
        gsap.fromTo(
          f,
          { clipPath: "inset(0 0 100% 0)" },
          {
            clipPath: "inset(0 0 0% 0)",
            ease: "none",
            scrollTrigger: { trigger: f, start: "top 85%", end: "top 35%", scrub: 0.6 },
          },
        );

      // Edição extra: o valor antigo é riscado e o novo entra.
      gsap
        .timeline({
          scrollTrigger: { trigger: ".c-extra", start: "top 65%", end: "bottom 70%", scrub: 1 },
        })
        .from(".c-extra-titulo", { yPercent: 40, opacity: 0 })
        .to(".c-risco", { scaleX: 1, stagger: 0.2 })
        .from(".c-novo", { opacity: 0, x: -8, stagger: 0.2 }, "<0.1");

      // Classificados: os anúncios entram com um deslocamento curto.
      gsap.from(".c-anuncio", {
        y: 24,
        opacity: 0,
        stagger: 0.15,
        duration: 0.8,
        ease: "expo.out",
        scrollTrigger: { trigger: ".c-classificados", start: "top 75%" },
      });
    }, el);

    return () => {
      ctx.revert();
      el.removeAttribute("data-motion");
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={raiz} className="c-raiz">
      {/* Primeira página: o cabeçalho é o da edição, com a navegação do site */}
      <section className="c-folha" aria-labelledby="c-manchete">
        <header className="c-masthead">
          <Link href="/" className="c-marca" aria-label="Conferai, página inicial">
            <Logotipo className="h-8 w-auto sm:h-10" />
          </Link>
          <nav aria-label="Principal">
            <ul className="c-nav">
              <li>
                <Link href="/precos">Preços</Link>
              </li>
              <li>
                <Link href="/entrar">Entrar</Link>
              </li>
              <li>
                <Link href="/cadastro" className="c-nav-acao">
                  Começar no Plano Gratuito
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        <span aria-hidden="true" className="c-fio-topo" />
        <p className="c-secao">Reforma Tributária</p>
        <h1 id="c-manchete" className="c-manchete">
          Todo resultado mostra de onde veio.
        </h1>
        <p className="c-linha-fina">
          Classificação, Simulação de CBS, IBS e Imposto Seletivo e tabelas oficiais para
          contadores, com a base legal e a Versão das tabelas em cada número.
        </p>
        <div className="c-colunas">
          <div className="c-coluna">
            <p className="c-capitular">
              O contador cadastra a Empresa atendida pelo CNPJ, importa a planilha do cliente e
              manda classificar todos os Itens de uma vez. Cada sugestão chega com o CST, o
              cClassTrib, o artigo da lei e a Versão das tabelas que a gerou.
            </p>
            <p>
              Quem confirma é o profissional, com data registrada. Quando a Receita publica uma nova
              Versão, o Conferai avisa quais Itens confirmados mudaram.
            </p>
            <Link href="/cadastro" className="c-acao">
              Começar no Plano Gratuito
            </Link>
            <p className="c-nota">
              Sem cartão. 1 Empresa atendida, 20 Classificações e 20 Simulações por mês.
            </p>
          </div>
          <span aria-hidden="true" className="c-fio-coluna" />
          <figure className="c-coluna c-olho">
            <blockquote className="c-olho-texto">“{ART_125.texto}”</blockquote>
            <figcaption className="c-nota">
              {ART_125.rotulo}. Base legal do Leite UHT, NCM 0401.10.10, cClassTrib 200003.
            </figcaption>
          </figure>
          <span aria-hidden="true" className="c-fio-coluna" />
          <div className="c-coluna">
            <p className="c-tabela-titulo">Itens do dia</p>
            <table className="c-cotacoes">
              <thead>
                <tr>
                  <th scope="col">NCM</th>
                  <th scope="col" className="c-n">
                    cClassTrib
                  </th>
                  <th scope="col" className="c-n">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody>
                {PLANILHA.map((l) => (
                  <tr key={l.ncm} className="c-cotacao">
                    <td>{l.ncm}</td>
                    <td className="c-n">
                      {l.resultado.tipo === "regra" ? l.resultado.cClassTrib : "—"}
                    </td>
                    <td className={`c-n c-estado c-estado-${l.resultado.tipo}`}>
                      {ESTADO_ROTULO[l.resultado.tipo]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="c-nota">Códigos da tabela oficial {VERSAO.codigo}; Itens de exemplo.</p>
          </div>
        </div>
      </section>

      {/* Caderno de Classificação, em formulário contínuo */}
      <section className="c-caderno" aria-labelledby="c-caderno-titulo">
        <div className="c-caderno-interno">
          <div className="c-caderno-texto">
            <p className="c-secao">Caderno de Classificação</p>
            <h2 id="c-caderno-titulo" className="c-titulo">
              Cada Item sai com a lei citada.
            </h2>
            <p>
              Classificar todos roda em segundo plano. Quando a tabela tem uma só resposta, a regra
              decide; quando não tem, a IA sugere citando a lei, e o que tem confiança baixa fica a
              revisar.
            </p>
            <p className="c-contagem">
              6 Itens, 3 sugeridos pela regra, 3 a revisar. Nenhum confirmado sem você.
            </p>
          </div>
          <div className="c-formulario" aria-hidden="true">
            <div className="c-form-cab">
              <span>01 Item</span>
              <span>02 NCM</span>
              <span>03 cClassTrib</span>
              <span>04 Estado</span>
            </div>
            <span aria-hidden="true" className="c-barra" />
            {PLANILHA.map((l) => (
              <div key={l.ncm} className="c-form-linha">
                <span aria-hidden="true" className="c-form-zebra" />
                <span className="c-form-valor">{l.descricao.toUpperCase()}</span>
                <span className="c-form-valor">{l.ncm.replaceAll(".", "")}</span>
                <span className="c-form-valor">
                  {l.resultado.tipo === "regra" ? l.resultado.cClassTrib : "---"}
                </span>
                <span className={`c-form-estado c-estado-${l.resultado.tipo}`}>
                  {ESTADO_ROTULO[l.resultado.tipo].toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O painel, fotografado: telas reais do produto, como foto de jornal com legenda */}
      <section className="c-folha" aria-labelledby="c-foto-titulo">
        <p className="c-secao">No painel</p>
        <h2 id="c-foto-titulo" className="c-titulo">
          O painel, como ele é.
        </h2>
        <figure className="c-foto">
          <div className="c-foto-quadro">
            <picture>
              <source
                srcSet="/landing/item-painel-dark.webp"
                media="(max-width: 40rem) and (prefers-color-scheme: dark)"
                width={1152}
                height={1800}
              />
              <source
                srcSet="/landing/item-painel-light.webp"
                media="(max-width: 40rem)"
                width={1152}
                height={1800}
              />
              <source srcSet="/landing/item-dark.webp" media="(prefers-color-scheme: dark)" />
              <img
                src="/landing/item-light.webp"
                width={2880}
                height={1800}
                loading="lazy"
                alt="Catálogo de uma Empresa atendida com 10 Itens: 2 confirmados, 2 sugeridos pela regra e 6 a revisar; ao lado, o painel do Leite UHT com CST 200, cClassTrib 200003, base legal art. 125, Versão das tabelas e quem confirmou."
              />
            </picture>
          </div>
          <figcaption className="c-nota">
            O catálogo depois de importar uma planilha de mercearia e rodar Classificar todos. Tela
            do Conferai, Empresa atendida de exemplo.
          </figcaption>
        </figure>
        <figure className="c-foto c-foto-menor">
          <div className="c-foto-quadro">
            <picture>
              <source
                srcSet="/landing/sim-recorte-dark.webp"
                media="(max-width: 40rem) and (prefers-color-scheme: dark)"
                width={1584}
                height={820}
              />
              <source
                srcSet="/landing/sim-recorte-light.webp"
                media="(max-width: 40rem)"
                width={1584}
                height={820}
              />
              <source srcSet="/landing/sim-dark.webp" media="(prefers-color-scheme: dark)" />
              <img
                src="/landing/sim-light.webp"
                width={2880}
                height={1440}
                loading="lazy"
                alt="Simulação 0001 do Leite UHT: 1.200 unidades, CBS, IBS e Imposto Seletivo de R$ 0,00 pelo art. 125, com a Versão das tabelas e a Classificação confirmada."
              />
            </picture>
          </div>
          <figcaption className="c-nota">
            A Simulação do mesmo Item, com a Versão das tabelas e a Classificação usada. Exporta em
            PDF para o cliente.
          </figcaption>
        </figure>
      </section>

      {/* Edição extra: nova Versão */}
      <section className="c-extra" aria-labelledby="c-extra-titulo">
        <div className="c-extra-interno">
          <p className="c-secao c-secao-clara">Edição extra, exemplo</p>
          <h2 id="c-extra-titulo" className="c-extra-titulo">
            Quando a Receita publica uma nova Versão das tabelas, você sabe antes do cliente.
          </h2>
          <table className="c-diff">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">cClassTrib antes</th>
                <th scope="col">Depois</th>
                <th scope="col">Efeito</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Leite UHT", "200003", "200003", "Não muda"],
                ["Medicamento genérico", "200005", "200030", "Muda: fica a revisar"],
                ["Pão de forma", "200003", "200003", "Não muda"],
              ].map(([item, antes, depois, efeito]) => (
                <tr key={item}>
                  <th scope="row">{item}</th>
                  <td className="c-antes">
                    {antes !== depois ? (
                      <del>
                        {antes}
                        <span aria-hidden="true" className="c-risco" />
                      </del>
                    ) : (
                      antes
                    )}
                  </td>
                  <td>{antes !== depois ? <ins className="c-novo">{depois}</ins> : depois}</td>
                  <td className="c-efeito">{efeito}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="c-nota c-nota-clara">
            A Classificação confirmada continua confirmada até você decidir. Códigos de exemplo.
          </p>
        </div>
      </section>

      {/* Agenda da madrugada */}
      <section className="c-folha" aria-labelledby="c-agenda-titulo">
        <p className="c-secao">Agenda</p>
        <h2 id="c-agenda-titulo" className="c-titulo">
          O que foi feito antes de você chegar.
        </h2>
        <ol className="c-agenda">
          {AGENDA.map(([hora, titulo, detalhe]) => (
            <li key={hora} className="c-agenda-item">
              <span className="c-hora">{hora}</span>
              <span>
                <strong>{titulo}</strong> {detalhe}
              </span>
            </li>
          ))}
        </ol>
        <p className="c-nota">
          Horários e quantidades de exemplo. A sincronização com a Receita é diária.
        </p>
      </section>

      {/* Fontes desta edição: a transparência que nenhum concorrente publica */}
      <section className="c-folha" aria-labelledby="c-fontes-titulo">
        <p className="c-secao">Fontes desta edição</p>
        <h2 id="c-fontes-titulo" className="c-titulo">
          De onde vem cada número.
        </h2>
        <dl className="c-fontes">
          <div>
            <dt>Tabelas</dt>
            <dd>
              Repositório público da Receita Federal, Versão {VERSAO.codigo} de {VERSAO.data},
              sincronizada todo dia. Cada resultado guarda a Versão que o gerou.
            </dd>
          </div>
          <div>
            <dt>Cálculo</dt>
            <dd>
              Motor da calculadora oficial de CBS, IBS e IS, que a Receita publicou sob licença MIT
              (Portaria Cotec 342/2026), portado e conferido contra o programa oficial nos testes.
            </dd>
          </div>
          <div>
            <dt>Base legal</dt>
            <dd>
              LC 214/2025, orientações da Receita e notas técnicas da NF-e e da NFS-e, citadas por
              artigo.
            </dd>
          </div>
          <div>
            <dt>Decisão</dt>
            <dd>
              Do profissional. O Conferai sugere e mostra o porquê; confirmar fica registrado com
              quem e quando.
            </dd>
          </div>
        </dl>
      </section>

      {/* Classificados: os Planos */}
      <section className="c-folha c-classificados" aria-labelledby="c-planos-titulo">
        <p className="c-secao">Classificados</p>
        <h2 id="c-planos-titulo" className="c-titulo">
          Planos
        </h2>
        <div className="c-anuncios">
          <article className="c-anuncio">
            <h3>Gratuito</h3>
            <p className="c-preco">R$ 0</p>
            <p>1 Empresa atendida, 20 Classificações e 20 Simulações por mês. Sem cartão.</p>
            <Link href="/cadastro" className="c-acao">
              Começar no Plano Gratuito
            </Link>
          </article>
          <article className="c-anuncio">
            <h3>Pro</h3>
            <p className="c-preco">
              R$ 99 <small>por mês</small>
            </p>
            <p>
              Empresas atendidas e Simulações ilimitadas, 1.000 Classificações por mês e o histórico
              das Versões.
            </p>
            <Link href="/precos" className="c-link">
              Comparar os Planos
            </Link>
          </article>
          <article className="c-anuncio c-anuncio-breve">
            <h3>Em breve</h3>
            <p>
              Simulador da transição até 2033, Auditoria de NF-e e NFS-e, API para ERPs e o app.
            </p>
          </article>
        </div>
      </section>

      <footer className="c-expediente">
        <p>
          <strong>Expediente.</strong> As tabelas vêm das soluções públicas da Receita, em Versões
          datadas registradas em cada resultado. A Classificação é sugestão; a decisão é do
          profissional.
        </p>
        {prototipo && (
          <Link href="/prototipos/motion" className="c-link">
            Voltar aos protótipos
          </Link>
        )}
      </footer>
    </div>
  );
};
