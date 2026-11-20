import {
  alvoMinimo,
  cores,
  densidade,
  espaco,
  estilosTexto,
  familias,
  movimento,
  raios,
  type Cores as TemaCores,
  tamanhos,
  verificar,
} from "@conferai/ui-tokens";
import { useState } from "react";
import {
  Cod,
  formatarRazao,
  type NomeEstado,
  Num,
  nomeVar,
  Pagina,
  razao,
  Secao,
  Selo,
  Tabela,
  valorDe,
} from "./ui";

export default { title: "Tokens" };

const grupos: { titulo: string; caminhos: string[] }[] = [
  { titulo: "Superfícies", caminhos: ["papel", "painel", "realce", "elevada"] },
  { titulo: "Texto", caminhos: ["tinta", "grafite", "nota"] },
  { titulo: "Linhas e foco", caminhos: ["borda", "divisor", "foco"] },
  { titulo: "Marca (fora de ação e de estado)", caminhos: ["marca"] },
  { titulo: "Ação primária", caminhos: ["acao.fundo", "acao.texto"] },
  {
    titulo: "Estados",
    caminhos: ["sugerida", "aRevisar", "confirmada", "divergente"].flatMap((s) => [
      `estado.${s}.texto`,
      `estado.${s}.fundo`,
    ]),
  },
];

const sobre = (c: TemaCores, caminho: string, fundo: "papel" | "painel") =>
  caminho === fundo || /^(papel|painel|realce|elevada|divisor|acao\.texto)$|fundo$/.test(caminho)
    ? "-"
    : formatarRazao(razao(valorDe(c, caminho), c[fundo]));

const PaletaDoTema = ({ tema }: { tema: "claro" | "escuro" }) => {
  const c = cores[tema];
  return (
    <div data-tema={tema} className="flex min-w-0 flex-col gap-6 border border-borda p-4">
      <h3 className="texto-titulo-bloco">Tema {tema}</h3>
      {grupos.map((g) => (
        <div key={g.titulo} className="flex flex-col gap-2">
          <h4 className="texto-rotulo text-grafite">{g.titulo}</h4>
          <Tabela
            colunas={["Cor", "Token e valor", "Sobre papel", "Sobre painel"]}
            linhas={g.caminhos.map((p) => [
              <span
                key={p}
                role="img"
                aria-label={`Amostra de ${p}`}
                className="block h-6 w-10 rounded-sm border border-borda"
                style={{ backgroundColor: `var(${nomeVar(p)})` }}
              />,
              <span key="t" className="flex flex-col">
                <Cod>{nomeVar(p)}</Cod>
                <Cod>{valorDe(c, p)}</Cod>
              </span>,
              <Num key="a">{sobre(c, p, "papel")}</Num>,
              <Num key="b">{sobre(c, p, "painel")}</Num>,
            ])}
          />
        </div>
      ))}
    </div>
  );
};

const ParesDoTema = ({ tema }: { tema: "claro" | "escuro" }) => {
  const rs = verificar(tema);
  return (
    <div data-tema={tema} className="flex min-w-0 flex-col gap-2 border border-borda p-4">
      <h3 className="texto-titulo-bloco">
        Tema {tema}: {rs.filter((r) => r.ok).length} de {rs.length} pares passam
      </h3>
      <Tabela
        colunas={["Par", "Mínimo", "Razão", "Resultado"]}
        linhas={rs.map((r) => [
          r.id,
          <Num key="m">{formatarRazao(r.minimo)}</Num>,
          <Num key="r">{formatarRazao(r.razao)}</Num>,
          r.ok ? "Passa" : "Falha",
        ])}
      />
    </div>
  );
};

export const Cores = () => (
  <Pagina titulo="Cores">
    <p className="texto-corpo max-w-prose">
      Fonte única em <Cod>packages/ui-tokens/src/cores.ts</Cod>. O tijolo da marca não é cor de ação
      nem de estado. Divergente e erro usam magenta e sempre levam ícone e rótulo. Razões truncadas
      em uma casa.
    </p>
    <Secao titulo="Papéis semânticos">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <PaletaDoTema tema="claro" />
        <PaletaDoTema tema="escuro" />
      </div>
    </Secao>
    <Secao titulo="Estados da Classificação, com ícone e rótulo">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        {(["claro", "escuro"] as const).map((t) => (
          <div key={t} data-tema={t} className="flex flex-wrap gap-3 border border-borda p-4">
            {(["sugerida", "aRevisar", "confirmada", "divergente"] as NomeEstado[]).map((s) => (
              <Selo key={s} estado={s} />
            ))}
          </div>
        ))}
      </div>
    </Secao>
    <Secao titulo="Contraste WCAG 2.2 AA, todos os pares verificados">
      <p className="texto-corpo max-w-prose">
        Texto 4,5:1 e componente, foco e gráfico 3:1. O teste do pacote falha se qualquer par cair
        abaixo.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <ParesDoTema tema="claro" />
        <ParesDoTema tema="escuro" />
      </div>
    </Secao>
  </Pagina>
);

// Tailwind só gera classes escritas por extenso no código; por isso a lista literal.
const classesDeTexto: Record<keyof typeof estilosTexto, string> = {
  display: "texto-display",
  tituloPagina: "texto-titulo-pagina",
  tituloSecao: "texto-titulo-secao",
  tituloBloco: "texto-titulo-bloco",
  corpo: "texto-corpo",
  rotulo: "texto-rotulo",
  legenda: "texto-legenda",
  tabela: "texto-tabela",
  numero: "texto-numero",
  codigo: "texto-codigo",
  numeroGrande: "texto-numero-grande",
};

const amostra = "Classificação sugerida com base legal e Versão das tabelas à vista";

export const Tipografia = () => (
  <Pagina titulo="Tipografia">
    <Secao titulo="Famílias">
      <Tabela
        colunas={["Papel", "Família", "Amostra"]}
        linhas={[
          [
            "Títulos",
            <Cod key="a">Literata</Cod>,
            <span key="b" className="font-titulo text-xl">
              ç ã õ ê á é í ó ú à ü ª º, Ação Ônibus
            </span>,
          ],
          [
            "Interface e texto",
            <Cod key="a">Atkinson Hyperlegible Next</Cod>,
            <span key="b" className="font-ui text-xl">
              ç ã õ ê á é í ó ú à ü ª º, Ação Ônibus
            </span>,
          ],
          [
            "Números e códigos",
            <Cod key="a">JetBrains Mono</Cod>,
            <span key="b" className="font-mono text-xl">
              0123456789 ç ã õ ª º
            </span>,
          ],
        ]}
      />
      <p className="texto-legenda text-grafite">
        Pilha completa em <Cod>{familias.ui}</Cod>.
      </p>
    </Secao>
    <Secao titulo="Estilos de texto">
      <div className="flex flex-col gap-4">
        {(Object.keys(estilosTexto) as (keyof typeof estilosTexto)[]).map((nome) => {
          const s = estilosTexto[nome];
          return (
            <div key={nome} className="flex flex-col gap-1 border-b border-divisor pb-3">
              <Cod>
                {classesDeTexto[nome]}: {s.familia}, {tamanhos[s.tamanho] * 16} px, peso {s.peso},
                entrelinha {s.entrelinha}
              </Cod>
              <p className={classesDeTexto[nome]}>
                {s.familia === "mono" ? "1.234,56  0000.00.00  12,5%" : amostra}
              </p>
            </div>
          );
        })}
      </div>
    </Secao>
    <Secao titulo="Algarismos tabulares, alinhados à direita">
      <p className="texto-legenda text-grafite">Valores ilustrativos, não vêm do motor.</p>
      <Tabela
        colunas={["Item", "Código", "Base de cálculo", "Alíquota"]}
        linhas={[
          [
            "Exemplo A",
            <Cod key="1">0000.00.00</Cod>,
            <Num key="2">1.111,11</Num>,
            <Num key="3">8,8%</Num>,
          ],
          [
            "Exemplo B",
            <Cod key="1">0000.00.00</Cod>,
            <Num key="2">12.345,60</Num>,
            <Num key="3">12,5%</Num>,
          ],
          [
            "Exemplo C",
            <Cod key="1">0000.00.00</Cod>,
            <Num key="2">987,00</Num>,
            <Num key="3">0,9%</Num>,
          ],
        ]}
      />
    </Secao>
  </Pagina>
);

export const EspacamentoRaiosESombras = () => (
  <Pagina titulo="Espaçamento, raios e sombras">
    <Secao titulo="Espaçamento, múltiplos de 4 px">
      <div className="flex flex-col gap-2">
        {Object.entries(espaco)
          .sort((a, b) => a[1] - b[1])
          .map(([k, px]) => (
            <div key={k} className="flex items-center gap-3">
              <Cod>espaço {k}</Cod>
              <Num>{px} px</Num>
              <span className="block h-3 bg-tinta" style={{ width: `var(--espaco-${k})` }} />
            </div>
          ))}
      </div>
    </Secao>
    <Secao titulo="Raios, cantos em esquadro como a moldura do Carimbo">
      <div className="flex flex-wrap gap-6">
        {Object.entries(raios).map(([k, px]) => (
          <div key={k} className="flex flex-col items-start gap-2">
            <span
              className="block size-16 border border-borda bg-painel"
              style={{ borderRadius: `var(--raio-${k})` }}
            />
            <Cod>raio {k}</Cod>
            <Num>{px === 9999 ? "pleno" : `${px} px`}</Num>
          </div>
        ))}
      </div>
    </Secao>
    <Secao titulo="Sombras, só em camadas que flutuam">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        {(["claro", "escuro"] as const).map((t) => (
          <div key={t} data-tema={t} className="flex flex-wrap gap-8 border border-borda p-8">
            <div className="shadow-popover rounded-md bg-elevada p-4">
              <p className="texto-rotulo">popover, {t}</p>
            </div>
            <div className="shadow-dialogo rounded-lg bg-elevada p-6">
              <p className="texto-rotulo">diálogo, {t}</p>
            </div>
          </div>
        ))}
      </div>
    </Secao>
  </Pagina>
);

export const Movimento = () => {
  const [ativo, setAtivo] = useState(false);
  return (
    <Pagina titulo="Movimento">
      <p className="texto-corpo max-w-prose">
        Com <Cod>prefers-reduced-motion: reduce</Cod> as durações caem para 0,01 ms. O foco aparece
        sem transição.
      </p>
      <button
        type="button"
        onClick={() => setAtivo((a) => !a)}
        className="texto-rotulo self-start rounded-sm bg-acao-fundo px-4 py-2 text-acao-texto"
      >
        Reproduzir
      </button>
      <div className="flex flex-col gap-3">
        {Object.entries(movimento.duracao).flatMap(([nome, ms]) =>
          Object.keys(movimento.easing).map((curva) => (
            <div key={`${nome}-${curva}`} className="flex items-center gap-3">
              <span className="w-56">
                <Cod>
                  {nome} {ms} ms, {curva}
                </Cod>
              </span>
              <div className="relative h-4 flex-1 border-b border-divisor">
                <span
                  className="absolute top-0 left-0 block size-4 bg-tinta"
                  style={{
                    transform: ativo ? "translateX(calc(100cqw - 1rem))" : "none",
                    transitionProperty: "transform",
                    transitionDuration: `var(--duracao-${nome})`,
                    transitionTimingFunction: `var(--easing-${curva})`,
                  }}
                />
              </div>
            </div>
          )),
        )}
      </div>
    </Pagina>
  );
};

const AmostraDeDensidade = ({ nome }: { nome: "padrao" | "confortavel" }) => (
  <div
    data-densidade={nome === "padrao" ? undefined : nome}
    className="flex min-w-0 flex-col gap-2"
  >
    <h3 className="texto-titulo-bloco">
      {nome === "padrao" ? "Padrão" : "Confortável"}, {densidade[nome].linha} px por linha
    </h3>
    <table className="w-full border-collapse text-left">
      <tbody>
        {["Exemplo A", "Exemplo B", "Exemplo C"].map((n, i) => (
          <tr
            key={n}
            className="texto-tabela border-b border-divisor"
            style={{ height: "var(--linha)" }}
          >
            <td style={{ paddingInline: "var(--celula-x)" }}>{n}</td>
            <td style={{ paddingInline: "var(--celula-x)" }}>
              <Num>{(i + 1) * 1111},11</Num>
            </td>
            <td style={{ paddingInline: "var(--celula-x)" }}>
              <Selo
                estado={(["sugerida", "confirmada", "divergente"] as NomeEstado[])[i] as NomeEstado}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const Densidade = () => (
  <Pagina titulo="Densidade do painel">
    <p className="texto-corpo max-w-prose">
      Linhas de 32 a 36 px por padrão e opção confortável nas Preferências. Alvo mínimo de{" "}
      {alvoMinimo} px (WCAG 2.5.8). Sem teste com usuários.
    </p>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
      <AmostraDeDensidade nome="padrao" />
      <AmostraDeDensidade nome="confortavel" />
    </div>
  </Pagina>
);

export const BlocoDeRastreabilidade = () => (
  <Pagina titulo="Bloco de rastreabilidade, prévia da forma">
    <p className="texto-corpo max-w-prose">
      O objeto-assinatura do produto (arquitetura de informação, 7.1): filete de nota de rodapé,
      rótulos e valores em duas colunas e o estado como carimbo. Só a Confirmada leva moldura dupla.
      Valores ilustrativos, o componente final é de outra etapa.
    </p>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
      {(["claro", "escuro"] as const).map((t) => (
        <div
          key={t}
          data-tema={t}
          className="flex min-w-0 flex-col gap-8 border border-divisor p-6"
        >
          <Bloco confirmada={false} />
          <Bloco confirmada />
        </div>
      ))}
    </div>
  </Pagina>
);

const Bloco = ({ confirmada }: { confirmada: boolean }) => (
  <aside aria-label="Rastreabilidade" className="flex flex-col gap-3">
    <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
    <dl className="texto-tabela grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1">
      <dt className="texto-rotulo text-grafite">Versão das tabelas</dt>
      <dd>
        <Cod>2026-10-01</Cod>
      </dd>
      <dt className="texto-rotulo text-grafite">Base legal</dt>
      <dd className="text-nota underline underline-offset-2">LC 214/2025, trecho de exemplo</dd>
      <dt className="texto-rotulo text-grafite">Origem</dt>
      <dd>{confirmada ? "Regra da tabela" : "Sugerida pela IA"}</dd>
      <dt className="texto-rotulo text-grafite">Estado</dt>
      <dd>
        {confirmada ? (
          <span className="inline-block border-2 border-estado-confirmada-texto p-0.5">
            <span className="block border border-estado-confirmada-texto">
              <Selo estado="confirmada" />
            </span>
          </span>
        ) : (
          <span className="inline-block border border-dashed border-estado-sugerida-texto">
            <Selo estado="sugerida" />
          </span>
        )}
      </dd>
      {confirmada && (
        <>
          <dt className="texto-rotulo text-grafite">Confirmada por</dt>
          <dd>
            Exemplo da Silva, <Cod>2026-11-19</Cod>
          </dd>
        </>
      )}
    </dl>
  </aside>
);
