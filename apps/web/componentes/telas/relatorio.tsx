"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatarData } from "../../dominio/formatar";
import type { Conta, EmpresaAtendida, VersaoTabelas } from "../../dominio/tipos";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { RegiaoRolavel } from "../ui/regiao-rolavel";

// Relatório do Simulador da Reforma como documento para PDF (modo Read, direção A, "nota de rodapé").
// A prévia mostra as folhas A4 como o PDF sai: sempre em papel claro, qualquer que seja o tema da tela,
// com o nome do escritório e o CRC no cabeçalho e o bloco de rastreabilidade no rodapé de cada página
// (arquitetura de informação, 7.1 e 7.6). No protótipo o arquivo sai pelo diálogo de impressão do
// navegador; na integração o servidor gera o PDF com este mesmo conteúdo.
export const DocumentoDoRelatorio = ({
  conta,
  empresa,
  titulo,
  subtitulo,
  versao,
  geradoEm,
  paginas,
  voltar,
}: {
  conta: Conta;
  empresa: EmpresaAtendida;
  titulo: string;
  subtitulo?: ReactNode;
  versao: VersaoTabelas;
  geradoEm: string;
  // Cada item é o miolo de uma página; a primeira leva o título.
  paginas: { chave: string; conteudo: ReactNode }[];
  voltar: { href: string; rotulo: string };
}) => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 print:hidden">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="texto-titulo-bloco">Relatório para PDF</p>
        <p className="texto-corpo max-w-prose text-grafite">
          É assim que o PDF sai: {paginas.length} páginas A4, com a Versão das tabelas e a base
          legal em cada uma.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Botao asChild variante="secundario">
          <Link href={voltar.href}>{voltar.rotulo}</Link>
        </Botao>
        <Botao variante="primario" onClick={() => window.print()}>
          Imprimir ou salvar em PDF
        </Botao>
      </div>
    </div>
    <Aviso
      tom="info"
      titulo="O PDF é sempre em papel claro, mesmo com o tema escuro"
      className="print:hidden"
    >
      Os gráficos usam textura e traço além da cor, então o relatório se lê impresso em preto e
      branco. Neste protótipo o arquivo sai pelo diálogo de impressão do navegador.
    </Aviso>
    <RegiaoRolavel
      rotulo="Prévia do PDF"
      className="overflow-x-auto bg-painel p-4 print:overflow-visible print:bg-transparent print:p-0"
    >
      <div className="mx-auto flex w-fit flex-col gap-6 print:gap-0">
        {paginas.map((p, i) => (
          <article
            key={p.chave}
            aria-label={`Página ${i + 1} de ${paginas.length}`}
            data-tema="claro"
            // 210 por 297 mm: o tamanho do papel, não um valor de design.
            className="folha flex min-h-[297mm] w-[210mm] flex-col border border-borda bg-papel p-12 text-tinta [--celula-x:6px]"
          >
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-borda pb-2">
              <p className="texto-rotulo">
                {conta.nomeEscritorio}, <span className="texto-codigo">{conta.crc}</span>
              </p>
              <p className="texto-legenda text-grafite">Simulador da Reforma, relatório</p>
            </header>
            <div className="flex flex-1 flex-col gap-6 py-6">
              {i === 0 && (
                <div className="flex flex-col gap-1">
                  <h1 className="texto-titulo-pagina text-balance">{titulo}</h1>
                  <p className="texto-corpo text-grafite">
                    {empresa.razaoSocial}, CNPJ <span className="texto-codigo">{empresa.cnpj}</span>
                    {subtitulo ? <>, {subtitulo}</> : null}
                  </p>
                </div>
              )}
              {p.conteudo}
            </div>
            <footer className="border-t border-borda pt-2">
              <BlocoRastreabilidade
                versao={versao}
                baseLegal={{
                  norma: "LC 214/2025",
                  dispositivo: "regras de transição (exemplo)",
                  href: "/tabelas/cclasstrib/900001",
                }}
                className="py-1"
                extras={[
                  {
                    rotulo: "Gerado em",
                    valor: <span className="texto-codigo">{formatarData(geradoEm)}</span>,
                  },
                  {
                    rotulo: "Página",
                    valor: (
                      <span className="texto-codigo">
                        {i + 1} de {paginas.length}
                      </span>
                    ),
                  },
                ]}
              />
            </footer>
          </article>
        ))}
      </div>
    </RegiaoRolavel>
  </div>
);
