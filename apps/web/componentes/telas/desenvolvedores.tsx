import Link from "next/link";
import type { ReactNode } from "react";
import { CabecalhoPublico } from "../cabecalho-publico";
import { RodapePublico } from "../rodape-publico";
import { Aviso } from "../ui/aviso";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { RegiaoRolavel } from "../ui/regiao-rolavel";

// Documentação da API (P7), em modo Read: estrutura para compreensão primeiro, medida de leitura de
// 72ch, índice da página ao lado só onde cabe. Os exemplos usam valores de preenchimento porque o motor
// ainda não os gera (DESIGN.md, páginas públicas); nenhum código fiscal, alíquota ou Versão é real.
export const link = "text-nota underline underline-offset-2 rounded-sm";

export type SecaoDoIndice = { id: string; titulo: string };

export const LEGENDA_PREENCHIMENTO = "Exemplo da forma, com valores de preenchimento.";

export const PaginaDeDocumentacao = ({
  atual,
  titulo,
  introducao,
  indice,
  children,
}: {
  atual: "visao-geral" | "referencia";
  titulo: string;
  introducao: ReactNode;
  indice: SecaoDoIndice[];
  children: ReactNode;
}) => (
  <>
    <CabecalhoPublico />
    <main id="conteudo" className="contentor flex flex-col gap-8 py-12">
      <header className="flex max-w-3xl flex-col gap-3">
        <h1 className="texto-display text-balance">{titulo}</h1>
        <p className="texto-corpo max-w-xl">{introducao}</p>
      </header>
      <NavegacaoAbas
        rotulo="Documentação da API"
        abas={[
          { href: "/desenvolvedores", rotulo: "Visão geral", atual: atual === "visao-geral" },
          {
            href: "/desenvolvedores/referencia",
            rotulo: "Referência",
            atual: atual === "referencia",
          },
          { href: "/desenvolvedores/sandbox", rotulo: "Sandbox, exige Conta" },
        ]}
      />
      <Aviso tom="info" titulo="Documentação em protótipo" className="max-w-xl">
        O contrato da API ainda não foi publicado. Quando for, esta página passa a ser gerada do
        OpenAPI, que sai dos contratos do projeto.
      </Aviso>
      <div className="grid min-w-0 gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="Nesta página" className="lg:sticky lg:top-6 lg:self-start">
          <p className="texto-rotulo text-grafite">Nesta página</p>
          <ul className="mt-1 flex flex-col">
            {indice.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="texto-corpo inline-flex min-h-(--controle) items-center rounded-sm text-nota underline underline-offset-2"
                >
                  {s.titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex min-w-0 max-w-3xl flex-col gap-12">{children}</div>
      </div>
    </main>
    <RodapePublico />
  </>
);

export const SecaoDeDoc = ({
  id,
  titulo,
  children,
}: {
  id: string;
  titulo: string;
  children: ReactNode;
}) => (
  <section aria-labelledby={id} className="flex min-w-0 scroll-mt-6 flex-col gap-4">
    <h2 id={id} className="texto-titulo-secao text-balance">
      {titulo}
    </h2>
    {children}
  </section>
);

export const P = ({ children }: { children: ReactNode }) => (
  <p className="texto-corpo max-w-xl text-pretty">{children}</p>
);

// Bloco de código numa região que rola e recebe foco por teclado (axe: scrollable-region-focusable).
export const Codigo = ({ rotulo, children }: { rotulo: string; children: string }) => (
  <figure className="flex min-w-0 flex-col gap-1">
    <figcaption className="texto-legenda text-pretty text-grafite">{rotulo}</figcaption>
    <RegiaoRolavel rotulo={rotulo} className="overflow-x-auto bg-painel">
      <pre className="texto-codigo px-3 py-2 text-left whitespace-pre">
        <code>{children}</code>
      </pre>
    </RegiaoRolavel>
  </figure>
);

export const Cod = ({ children }: { children: ReactNode }) => (
  <code className="texto-codigo rounded-sm bg-painel px-1">{children}</code>
);

// Tabela de leitura, sem ordenação nem seleção: HTML simples, para a página seguir no servidor.
// Colunas em `codigo` usam a mono, à esquerda: são nomes de campo e caminhos, não números fiscais
// (a regra tabular vale para valores, que esta tabela não traz).
export const TabelaDeDoc = ({
  rotulo,
  colunas,
  linhas,
  codigo = [],
}: {
  rotulo: string;
  colunas: string[];
  linhas: ReactNode[][];
  codigo?: number[];
}) => (
  <RegiaoRolavel rotulo={rotulo} className="overflow-x-auto bg-papel">
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-borda">
          {colunas.map((c) => (
            <th
              key={c}
              scope="col"
              className="texto-rotulo h-(--linha) px-(--celula-x) text-left text-grafite"
            >
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={String(l[0])} className="border-b border-divisor">
            {l.map((cel, i) => (
              <td
                // biome-ignore lint/suspicious/noArrayIndexKey: colunas fixas, sem reordenação
                key={i}
                className={`px-(--celula-x) py-(--celula-y) align-top ${codigo.includes(i) ? "texto-codigo whitespace-nowrap" : "texto-tabela"}`}
              >
                {cel}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </RegiaoRolavel>
);

export const IrPara = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className={link}>
    {children}
  </Link>
);
