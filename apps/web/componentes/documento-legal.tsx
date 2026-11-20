import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { formatarData } from "../dominio/formatar";
import type { Bloco, DocumentoLegal } from "../dominio/legal/tipos";
import { VIGENTE_DESDE } from "../dominio/legal/versoes";
import { CabecalhoPublico } from "./cabecalho-publico";
import { RodapePublico } from "./rodape-publico";
import { RegiaoRolavel } from "./ui/regiao-rolavel";

const link = "text-nota underline underline-offset-2 rounded-sm";
// Campo ainda a preencher pelo responsável pelo Conferai: aparece destacado e nunca passa despercebido.
const CAMPOS = ["razão social", "CNPJ/CPF", "contato", "foro"];

// Texto corrido com três marcas: **negrito**, [texto](/rota) e [campo a preencher].
const MARCAS = /(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]*\)|\[[^\]]+\])/g;
const Texto = ({ texto }: { texto: string }): ReactNode =>
  texto.split(MARCAS).map((parte, i) => {
    const chave = `${i}-${parte}`;
    if (parte.startsWith("**")) return <strong key={chave}>{parte.slice(2, -2)}</strong>;
    const ancora = parte.match(/^\[([^\]]+)\]\((\/[^)]*)\)$/);
    if (ancora)
      return (
        <Link key={chave} href={ancora[2] as string} className={link}>
          {ancora[1]}
        </Link>
      );
    const campo = parte.match(/^\[([^\]]+)\]$/)?.[1];
    if (campo && CAMPOS.includes(campo))
      return (
        <mark key={chave} className="rounded-sm bg-aviso-fundo px-1 text-aviso-texto">
          {parte}
        </mark>
      );
    return <Fragment key={chave}>{parte}</Fragment>;
  });

const BlocoDoTexto = ({ bloco }: { bloco: Bloco }) => {
  if (typeof bloco === "string")
    return (
      <p className="texto-corpo">
        <Texto texto={bloco} />
      </p>
    );
  if ("lista" in bloco)
    return (
      <ul className="texto-corpo flex list-disc flex-col gap-2 pl-5">
        {bloco.lista.map((item) => (
          <li key={item}>
            <Texto texto={item} />
          </li>
        ))}
      </ul>
    );
  const { colunas, linhas } = bloco.tabela;
  return (
    <RegiaoRolavel rotulo="Dados tratados" className="overflow-x-auto">
      <table className="texto-tabela w-full min-w-[40rem] border-collapse text-left align-top">
        <thead>
          <tr className="border-b border-borda">
            {colunas.map((c) => (
              <th key={c} scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => (
            <tr key={linha[0]} className="border-b border-divisor align-top">
              {linha.map((celula) => (
                <td key={celula} className="px-3 py-3">
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </RegiaoRolavel>
  );
};

// Páginas P3 e P4 (modo Read): coluna de leitura, índice do documento e versão com data. O aviso de
// revisão jurídica é discreto, mas fica no topo: o texto é redação do projeto, não parecer de advogado.
export const PaginaLegal = ({
  documento,
  versao,
}: {
  documento: DocumentoLegal;
  versao: string;
}) => (
  <>
    <CabecalhoPublico />
    <main id="conteudo" className="contentor flex flex-col gap-8 py-12 lg:py-16">
      <header className="flex max-w-[65ch] flex-col gap-3">
        <h1 className="texto-display">{documento.titulo}</h1>
        <p className="texto-corpo text-grafite">{documento.resumo}</p>
        <p className="texto-legenda text-grafite">
          Versão <span className="texto-codigo">{versao}</span>, vigente desde{" "}
          <time dateTime={VIGENTE_DESDE}>{formatarData(VIGENTE_DESDE)}</time>.
        </p>
        <p className="texto-legenda rounded-sm bg-painel px-3 py-2 text-grafite">
          Este texto deve ser revisado por advogado antes do lançamento.
        </p>
      </header>
      <nav aria-label="Neste documento" className="max-w-[65ch]">
        <h2 className="texto-rotulo mb-2 text-grafite">Neste documento</h2>
        <ol className="texto-corpo flex flex-col">
          {documento.secoes.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="inline-flex min-h-[var(--controle)] items-center text-nota underline underline-offset-2 hover:bg-realce"
              >
                {s.titulo}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="flex flex-col gap-10">
        {documento.secoes.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-titulo`}
            className="flex max-w-[65ch] scroll-mt-8 flex-col gap-3 data-[larga]:max-w-none"
            data-larga={s.blocos.some((b) => typeof b !== "string" && "tabela" in b) || undefined}
          >
            <h2 id={`${s.id}-titulo`} className="texto-titulo-secao border-b border-divisor pb-2">
              {s.titulo}
            </h2>
            {s.blocos.map((b) => (
              <BlocoDoTexto
                key={typeof b === "string" ? b : JSON.stringify(b).slice(0, 80)}
                bloco={b}
              />
            ))}
          </section>
        ))}
      </div>
    </main>
    <RodapePublico />
  </>
);
