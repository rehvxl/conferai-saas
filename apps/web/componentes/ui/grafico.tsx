"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { formatarInteiro } from "../../dominio/formatar";
import { cn } from "./cn";

// Gráficos do Conferai (DESIGN.md: plano, tipográfico, a cor fala pouco). Dois formatos, ambos sobre a
// regra "a tabela vem primeiro": o gráfico repete os números de uma tabela que está na mesma tela e é
// para apresentar ao cliente (história 67), nunca a única forma de ler o dado.
//
// - Barras empilhadas: partes de um todo ao longo dos anos (CBS, IBS e tributos atuais), com linha de
//   referência tracejada para o "antes". Sem pizza, sem donut.
// - Linhas: uma série por Cenário, no máximo três, num só eixo (nunca dois eixos).
//
// Nunca só a cor: cada série tem textura ou traço e marcador próprios, a legenda usa a mesma forma, e o
// gráfico sobrevive à impressão em preto e branco. Cores vêm dos tokens e trocam com o tema. Texto de
// eixo em 14 px: o SVG é desenhado na largura real do contêiner, sem escalar, para o texto não
// encolher no celular. `Number(...)` só posiciona as marcas; todo valor escrito é o texto decimal.

export type Textura = "solido" | "hachura" | "pontos";
export type Traco = "solido" | "tracejado" | "pontilhado";
export type Marcador = "circulo" | "quadrado" | "triangulo";

export type SerieEmpilhada = {
  id: string;
  rotulo: string;
  // Texto decimal por categoria ("1250.00"); a primeira série fica embaixo.
  valores: string[];
  textura: Textura;
};

export type SerieDeLinha = {
  id: string;
  rotulo: string;
  valores: string[];
  traco: Traco;
  marcador: Marcador;
};

const ALTURA = 280;
const ALTURA_CELULAR = 240;
const ESCALA_LARGURA_INICIAL = 720;

const useLargura = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(ESCALA_LARGURA_INICIAL);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setLargura(Math.max(240, Math.floor(el.getBoundingClientRect().width)));
    const o = new ResizeObserver(([e]) => {
      if (e) setLargura(Math.max(240, Math.floor(e.contentRect.width)));
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, largura] as const;
};

const passoDoEixo = (max: number, alvo = 4) => {
  const bruto = max / alvo;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
};

const eixoY = (max: number) => {
  if (!(max > 0)) return { teto: 1, ticks: [0, 1] };
  const passo = passoDoEixo(max);
  const n = Math.ceil(max / passo);
  return { teto: n * passo, ticks: Array.from({ length: n + 1 }, (_, i) => i * passo) };
};

const rotuloDoTick = (v: number) => formatarInteiro(Math.round(v));

// ---- Texturas e traços (a mesma forma no gráfico e na legenda) ---------------------------------

const Texturas = ({ id }: { id: string }) => (
  <defs>
    <pattern
      id={`${id}-hachura`}
      patternUnits="userSpaceOnUse"
      width="6"
      height="6"
      patternTransform="rotate(45)"
    >
      <rect width="6" height="6" className="fill-papel" />
      <line x1="0" y1="0" x2="0" y2="6" strokeWidth="2.5" className="stroke-nota" />
    </pattern>
    <pattern id={`${id}-pontos`} patternUnits="userSpaceOnUse" width="5" height="5">
      <rect width="5" height="5" className="fill-painel" />
      <circle cx="2.5" cy="2.5" r="1.1" className="fill-grafite" />
    </pattern>
  </defs>
);

const preenchimento = (id: string, t: Textura) => (t === "solido" ? undefined : `url(#${id}-${t})`);
const classeDaTextura = (t: Textura) =>
  t === "solido" ? "fill-tinta stroke-tinta" : t === "hachura" ? "stroke-nota" : "stroke-borda";

const tracejado = (t: Traco) =>
  t === "tracejado" ? "7 5" : t === "pontilhado" ? "1.5 5" : undefined;
const classeDoTraco = (i: number) =>
  i === 0 ? "stroke-tinta" : i === 1 ? "stroke-nota" : "stroke-grafite";
const classeDoMarcador = (i: number) =>
  i === 0
    ? "fill-tinta stroke-tinta"
    : i === 1
      ? "fill-papel stroke-nota"
      : "fill-papel stroke-grafite";

const Marca = ({ tipo, x, y, i }: { tipo: Marcador; x: number; y: number; i: number }) => {
  const c = classeDoMarcador(i);
  if (tipo === "quadrado")
    return <rect x={x - 3.5} y={y - 3.5} width="7" height="7" strokeWidth="2" className={c} />;
  if (tipo === "triangulo")
    return (
      <path
        d={`M${x} ${y - 4.5} L${x + 4.5} ${y + 3.5} L${x - 4.5} ${y + 3.5} Z`}
        strokeWidth="2"
        className={c}
      />
    );
  return <circle cx={x} cy={y} r="3.5" strokeWidth="2" className={c} />;
};

// ---- Legenda -----------------------------------------------------------------------------------

type ItemDeLegenda = { id: string; rotulo: string; amostra: ReactNode };

const Legenda = ({ itens }: { itens: ItemDeLegenda[] }) => (
  <ul className="texto-legenda flex flex-wrap gap-x-5 gap-y-1">
    {itens.map((i) => (
      <li key={i.id} className="flex items-center gap-2">
        {i.amostra}
        {i.rotulo}
      </li>
    ))}
  </ul>
);

const AmostraDeBloco = ({ id, textura }: { id: string; textura: Textura }) => (
  <svg width="16" height="16" aria-hidden="true" focusable="false">
    <Texturas id={`${id}-leg`} />
    <rect
      x="1"
      y="1"
      width="14"
      height="14"
      strokeWidth="1.5"
      fill={preenchimento(`${id}-leg`, textura)}
      className={classeDaTextura(textura)}
    />
  </svg>
);

const AmostraDeTraco = ({
  traco,
  marcador,
  i,
}: {
  traco: Traco;
  marcador: Marcador;
  i: number;
}) => (
  <svg width="30" height="16" aria-hidden="true" focusable="false">
    <line
      x1="1"
      y1="8"
      x2="29"
      y2="8"
      strokeWidth="2"
      strokeDasharray={tracejado(traco)}
      strokeLinecap="butt"
      className={classeDoTraco(i)}
    />
    <Marca tipo={marcador} x={15} y={8} i={i} />
  </svg>
);

// ---- Moldura comum -----------------------------------------------------------------------------

const Moldura = ({
  titulo,
  descricao,
  unidade,
  legenda,
  children,
  contenedor,
  className,
}: {
  titulo: string;
  descricao: string;
  unidade: string;
  legenda: ReactNode;
  children: ReactNode;
  contenedor: React.RefObject<HTMLDivElement | null>;
  className?: string;
}) => {
  const id = useId();
  return (
    <figure aria-labelledby={`${id}-t`} className={cn("flex min-w-0 flex-col gap-2", className)}>
      <figcaption id={`${id}-t`} className="texto-titulo-bloco">
        {titulo}
        <span className="texto-legenda ml-2 font-normal text-grafite">{unidade}</span>
      </figcaption>
      {legenda}
      <div ref={contenedor} role="img" aria-label={`${titulo}. ${descricao}`} className="w-full">
        {children}
      </div>
      <p className="texto-legenda text-grafite">O gráfico repete a tabela desta tela.</p>
    </figure>
  );
};

const geometria = (largura: number, teto: number) => {
  const celular = largura < 420;
  const altura = celular ? ALTURA_CELULAR : ALTURA;
  const largRotulo = rotuloDoTick(teto).length * 8.6;
  const esq = Math.ceil(largRotulo) + 12;
  const dir = 8;
  const topo = 10;
  const base = 28;
  return { altura, esq, dir, topo, base, w: largura - esq - dir, h: altura - topo - base };
};

const Grade = ({
  g,
  teto,
  ticks,
  categorias,
  x,
}: {
  g: ReturnType<typeof geometria>;
  teto: number;
  ticks: number[];
  categorias: string[];
  x: (i: number) => number;
}) => {
  // Faixa estreita (celular): o ano vira os dois últimos dígitos, que ainda cabem em 14 px.
  const curto = g.w / categorias.length < 46;
  return (
    <>
      {ticks.map((t) => {
        const y = g.topo + g.h - (t / teto) * g.h;
        return (
          <g key={t}>
            <line
              x1={g.esq}
              x2={g.esq + g.w}
              y1={y}
              y2={y}
              strokeWidth="1"
              className={t === 0 ? "stroke-borda" : "stroke-divisor"}
            />
            <text
              x={g.esq - 8}
              y={y}
              textAnchor="end"
              dominantBaseline="central"
              className="texto-numero fill-grafite"
            >
              {rotuloDoTick(t)}
            </text>
          </g>
        );
      })}
      {categorias.map((c, i) => (
        <text
          key={c}
          x={x(i)}
          y={g.topo + g.h + 20}
          textAnchor="middle"
          className="texto-numero fill-grafite"
        >
          {curto && c.length === 4 ? c.slice(2) : c}
        </text>
      ))}
    </>
  );
};

// ---- Barras empilhadas -------------------------------------------------------------------------

export const GraficoDeBarrasEmpilhadas = ({
  titulo,
  descricao,
  unidade = "Valores em reais (R$)",
  categorias,
  series,
  referencia,
  className,
}: {
  titulo: string;
  // Resumo em uma ou duas frases para quem não vê o desenho; os números estão na tabela da tela.
  descricao: string;
  unidade?: string;
  categorias: string[];
  series: SerieEmpilhada[];
  // Linha tracejada horizontal (o "antes"), no mesmo eixo.
  referencia?: { rotulo: string; valor: string };
  className?: string;
}) => {
  const id = useId().replace(/:/g, "");
  const [ref, largura] = useLargura();
  const totais = categorias.map((_, i) =>
    series.reduce((s, x) => s + Number(x.valores[i] ?? 0), 0),
  );
  const { teto, ticks } = eixoY(Math.max(...totais, Number(referencia?.valor ?? 0)));
  const g = geometria(largura, teto);
  const banda = g.w / categorias.length;
  const larg = Math.min(banda * 0.62, 44);
  const x = (i: number) => g.esq + banda * (i + 0.5);
  const y = (v: number) => g.topo + g.h - (v / teto) * g.h;
  return (
    <Moldura
      titulo={titulo}
      descricao={descricao}
      unidade={unidade}
      contenedor={ref}
      className={className}
      legenda={
        <Legenda
          itens={[
            ...[...series].reverse().map((s) => ({
              id: s.id,
              rotulo: s.rotulo,
              amostra: <AmostraDeBloco id={`${id}-${s.id}`} textura={s.textura} />,
            })),
            ...(referencia
              ? [
                  {
                    id: "referencia",
                    rotulo: referencia.rotulo,
                    amostra: (
                      <svg width="30" height="16" aria-hidden="true" focusable="false">
                        <line
                          x1="1"
                          y1="8"
                          x2="29"
                          y2="8"
                          strokeWidth="2"
                          strokeDasharray="7 5"
                          className="stroke-tinta"
                        />
                      </svg>
                    ),
                  },
                ]
              : []),
          ]}
        />
      }
    >
      <svg
        width="100%"
        viewBox={`0 0 ${largura} ${g.altura}`}
        height={g.altura}
        aria-hidden="true"
        focusable="false"
        className="block [&_*]:transition-none"
      >
        <Texturas id={id} />
        <Grade g={g} teto={teto} ticks={ticks} categorias={categorias} x={x} />
        {categorias.map((c, i) => {
          let acima = 0;
          return (
            <g key={c}>
              {series.map((s) => {
                const v = Number(s.valores[i] ?? 0);
                const topoDaBarra = y(acima + v);
                const alturaDaBarra = y(acima) - topoDaBarra;
                acima += v;
                if (alturaDaBarra < 0.5) return null;
                return (
                  <rect
                    key={s.id}
                    x={x(i) - larg / 2}
                    y={topoDaBarra}
                    width={larg}
                    height={alturaDaBarra}
                    strokeWidth="1.5"
                    fill={preenchimento(id, s.textura)}
                    className={classeDaTextura(s.textura)}
                  />
                );
              })}
            </g>
          );
        })}
        {referencia && (
          <line
            x1={g.esq}
            x2={g.esq + g.w}
            y1={y(Number(referencia.valor))}
            y2={y(Number(referencia.valor))}
            strokeWidth="2"
            strokeDasharray="7 5"
            className="stroke-tinta"
          />
        )}
      </svg>
    </Moldura>
  );
};

// ---- Linhas ------------------------------------------------------------------------------------

export const GraficoDeLinhas = ({
  titulo,
  descricao,
  unidade = "Valores em reais (R$)",
  categorias,
  series,
  className,
}: {
  titulo: string;
  descricao: string;
  unidade?: string;
  categorias: string[];
  // No máximo três: mais que isso é tabela (e a legenda não distingue mais formas).
  series: SerieDeLinha[];
  className?: string;
}) => {
  const [ref, largura] = useLargura();
  const todos = series.flatMap((s) => s.valores.map(Number));
  const { teto, ticks } = eixoY(Math.max(...todos, 0));
  const g = geometria(largura, teto);
  const banda = g.w / categorias.length;
  const x = (i: number) => g.esq + banda * (i + 0.5);
  const y = (v: number) => g.topo + g.h - (v / teto) * g.h;
  return (
    <Moldura
      titulo={titulo}
      descricao={descricao}
      unidade={unidade}
      contenedor={ref}
      className={className}
      legenda={
        <Legenda
          itens={series.map((s, i) => ({
            id: s.id,
            rotulo: s.rotulo,
            amostra: <AmostraDeTraco traco={s.traco} marcador={s.marcador} i={i} />,
          }))}
        />
      }
    >
      <svg
        width="100%"
        viewBox={`0 0 ${largura} ${g.altura}`}
        height={g.altura}
        aria-hidden="true"
        focusable="false"
        className="block [&_*]:transition-none"
      >
        <Grade g={g} teto={teto} ticks={ticks} categorias={categorias} x={x} />
        {series.map((s, i) => (
          <g key={s.id}>
            <polyline
              fill="none"
              strokeWidth="2"
              strokeDasharray={tracejado(s.traco)}
              strokeLinejoin="round"
              className={classeDoTraco(i)}
              points={s.valores.map((v, k) => `${x(k)},${y(Number(v))}`).join(" ")}
            />
            {s.valores.map((v, k) => (
              <Marca key={categorias[k]} tipo={s.marcador} x={x(k)} y={y(Number(v))} i={i} />
            ))}
          </g>
        ))}
      </svg>
    </Moldura>
  );
};
