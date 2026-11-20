"use client";

import Link from "next/link";
import { useState } from "react";
import {
  type Auditoria,
  type DocumentoAuditado,
  gravidades,
  type ResumoDaAuditoria,
  rotuloDaGravidade,
  rotuloDoTipo,
  rotuloDoTipoDeDivergencia,
  textoDoMotivo,
} from "../../dominio/auditoria";
import { HOJE } from "../../dominio/fixtures";
import { formatarData } from "../../dominio/formatar";
import type { Conta, EmpresaAtendida } from "../../dominio/tipos";
import { link } from "../auditoria/comum";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { Definicoes } from "../ui/definicoes";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { RegiaoRolavel } from "../ui/regiao-rolavel";

type Linha = {
  documento: DocumentoAuditado;
  id: string;
  item: string;
  tipo: string;
  gravidade: string;
  titulo: string;
  esperado: string;
  encontrado: string;
  base: string;
  versao: string;
};

const cabecalhoDaPlanilha = [
  "Documento",
  "Item",
  "Tipo",
  "Gravidade",
  "Divergência",
  "Esperado",
  "Encontrado",
  "Base legal",
  "Versão",
];

const linhasDe = (documentos: DocumentoAuditado[]): Linha[] =>
  documentos
    .flatMap((documento) =>
      documento.divergencias.map((v) => ({
        documento,
        id: v.id,
        item: v.itemNumero ? String(v.itemNumero) : "Documento",
        tipo: rotuloDoTipoDeDivergencia[v.tipo],
        gravidade: rotuloDaGravidade[v.gravidade],
        titulo: v.titulo,
        esperado: v.esperado,
        encontrado: v.encontrado,
        base: `${v.baseLegal.norma}, ${v.baseLegal.dispositivo}`,
        versao: documento.versao?.id ?? "",
        peso: gravidades.indexOf(v.gravidade),
      })),
    )
    .sort((a, b) => a.peso - b.peso || a.documento.numero.localeCompare(b.documento.numero));

const nome = (d: DocumentoAuditado) => `${rotuloDoTipo[d.tipo]} ${d.numero}`;

// ---- Prévia da exportação (PDF e planilha, 77) --------------------------------------------------

export const ExportarAuditoria = ({
  empresa,
  auditoria,
  resumo,
  documentos,
  conta,
  formato,
  estado,
}: {
  empresa: EmpresaAtendida;
  auditoria: Auditoria;
  resumo: ResumoDaAuditoria;
  documentos: DocumentoAuditado[];
  conta: Conta;
  formato: "pdf" | "planilha";
  estado: string;
}) => {
  const base = `/empresas/${empresa.id}/auditorias/${auditoria.id}`;
  const [gerado, setGerado] = useState(false);
  const [gerando, setGerando] = useState(false);
  const linhas = linhasDe(documentos);
  const naoConferidos = documentos.filter((d) => d.situacao === "nao-conferido");
  const versoes = resumo.versoes.map((v) => ({ ...v.versao, documentos: v.documentos }));
  const porPagina = 6;
  const paginas = [linhas.slice(0, porPagina), linhas.slice(porPagina, porPagina * 2)];
  const nPaginas = Math.max(
    1,
    Math.ceil(linhas.length / porPagina) + (naoConferidos.length ? 1 : 0),
  );
  const nomeDoArquivo =
    formato === "pdf"
      ? `auditoria-${auditoria.numero}-${empresa.nomeCurto.toLowerCase().replace(/\W+/g, "-")}.pdf`
      : `auditoria-${auditoria.numero}-${empresa.nomeCurto.toLowerCase().replace(/\W+/g, "-")}.xlsx`;

  const gerar = () => {
    setGerando(true);
    setTimeout(() => {
      setGerando(false);
      setGerado(true);
    }, 900);
  };

  const rodape = (pagina: number) => (
    <footer className="border-t border-borda">
      <BlocoRastreabilidade
        versao={versoes}
        extras={[
          { rotulo: "Base legal", valor: "Por divergência, na coluna Base legal" },
          {
            rotulo: "Classificações usadas",
            valor: `Confirmadas no catálogo de ${empresa.nomeCurto}`,
          },
        ]}
      />
      <p className="texto-legenda flex justify-between text-grafite">
        <span>
          {conta.nomeEscritorio}, <span className="texto-codigo">{conta.crc}</span>
        </span>
        <span>
          Página <span className="texto-numero">{pagina}</span> de{" "}
          <span className="texto-numero">{nPaginas}</span>
        </span>
      </p>
    </footer>
  );

  const tabelaDoPdf = (rows: Linha[]) => (
    <table className="texto-tabela w-full min-w-[46rem] border-collapse text-left">
      <thead>
        <tr className="border-b border-borda">
          {["Documento", "Gravidade", "Divergência", "Esperado", "Encontrado", "Base legal"].map(
            (c) => (
              <th key={c} scope="col" className="texto-rotulo px-2 py-1 text-grafite">
                {c}
              </th>
            ),
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((l) => (
          <tr key={l.id} className="border-b border-divisor align-top">
            <td className="px-2 py-1 whitespace-nowrap">{nome(l.documento)}</td>
            <td className="px-2 py-1">{l.gravidade}</td>
            <td className="px-2 py-1">{l.titulo}</td>
            <td className="texto-codigo min-w-32 px-2 py-1">{l.esperado}</td>
            <td className="texto-codigo min-w-32 px-2 py-1">{l.encontrado}</td>
            <td className="min-w-44 px-2 py-1">{l.base}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo={`Exportar a Auditoria ${auditoria.numero}`}
        descricao="Confira o que vai no arquivo. O PDF e a planilha levam o mesmo conteúdo, com a Versão das tabelas e a base legal de cada divergência."
        acoes={
          <>
            <Botao variante="primario" carregando={gerando} onClick={gerar}>
              {formato === "pdf" ? "Baixar o PDF" : "Baixar a planilha"}
            </Botao>
            <Botao asChild variante="secundario">
              <Link href={base}>Voltar ao relatório</Link>
            </Botao>
          </>
        }
      />
      <NavegacaoAbas
        rotulo="Formato da exportação"
        abas={[
          { href: `${base}/exportar?formato=pdf`, rotulo: "PDF", atual: formato === "pdf" },
          {
            href: `${base}/exportar?formato=planilha`,
            rotulo: "Planilha",
            atual: formato === "planilha",
          },
        ]}
      />
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas
          ultimaSincronizacao="12/11/2026"
          versaoId={versoes[0]?.id ?? ""}
        />
      )}
      {gerado && (
        <Aviso
          tom="sucesso"
          titulo={`${formato === "pdf" ? "PDF" : "Planilha"} gerado: ${nomeDoArquivo}`}
          acao={
            <Botao variante="fantasma" onClick={() => setGerado(false)}>
              Dispensar
            </Botao>
          }
        >
          {formato === "pdf"
            ? "O bloco de rastreabilidade está em cada página, com o nome do escritório e o CRC."
            : "As colunas são as da tela, na mesma ordem, e a aba Rastreabilidade traz a Versão e a base legal."}
        </Aviso>
      )}
      {estado === "desatualizadas" && (
        <p className="texto-legenda max-w-prose text-grafite">
          O arquivo gerado nesta condição leva a mesma faixa, com a data da última sincronização.
        </p>
      )}

      <RegiaoComEstados
        estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
        carregando={{ titulo: "Montando a prévia", linhas: 6 }}
        vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
        erro={{
          titulo: "Não foi possível montar a prévia",
          descricao: "O servidor não respondeu. O relatório não foi alterado.",
          acao: { rotulo: "Tentar de novo", href: `${base}/exportar?formato=${formato}` },
        }}
      >
        {formato === "pdf" ? (
          <div className="flex flex-col gap-6 bg-painel p-4">
            <p className="texto-legenda text-grafite">
              Prévia das {Math.min(2, nPaginas)} primeiras páginas, de {nPaginas}. O arquivo real é
              em papel branco; a prévia segue o tema da tela.
            </p>
            {[1, 2].slice(0, nPaginas).map((pagina) => (
              <article
                key={pagina}
                aria-label={`Página ${pagina} de ${nPaginas} do PDF`}
                className="mx-auto flex w-full max-w-4xl flex-col gap-4 border border-borda bg-papel p-5"
              >
                <header className="flex flex-col gap-1 border-b border-divisor pb-3">
                  <p className="texto-legenda text-grafite">
                    {conta.nomeEscritorio}, <span className="texto-codigo">{conta.crc}</span>
                  </p>
                  <h2 className="texto-titulo-secao">
                    {pagina === 1 ? `Relatório de Auditoria ${auditoria.numero}` : "Continuação"}
                  </h2>
                  <p className="texto-legenda text-grafite">
                    {empresa.razaoSocial}, CNPJ <span className="texto-codigo">{empresa.cnpj}</span>
                    , documentos emitidos de{" "}
                    <span className="texto-codigo">{formatarData(auditoria.periodoDe)}</span> a{" "}
                    <span className="texto-codigo">{formatarData(auditoria.periodoAte)}</span>,
                    gerado em <span className="texto-codigo">{formatarData(HOJE)}</span>
                  </p>
                </header>
                {pagina === 1 && (
                  <Definicoes
                    itens={[
                      {
                        rotulo: "Documentos",
                        valor: <span className="texto-numero">{resumo.documentos}</span>,
                      },
                      {
                        rotulo: "Sem divergência",
                        valor: <span className="texto-numero">{resumo.situacoes.conforme}</span>,
                      },
                      {
                        rotulo: "Com divergência",
                        valor: <span className="texto-numero">{resumo.situacoes.divergente}</span>,
                      },
                      {
                        rotulo: "Não conferidos",
                        valor: (
                          <span className="texto-numero">{resumo.situacoes["nao-conferido"]}</span>
                        ),
                      },
                      {
                        rotulo: "Divergências",
                        valor: (
                          <span>
                            <span className="texto-numero">{resumo.porGravidade.alta}</span> altas,{" "}
                            <span className="texto-numero">{resumo.porGravidade.media}</span>{" "}
                            médias,{" "}
                            <span className="texto-numero">{resumo.porGravidade.baixa}</span> baixas
                          </span>
                        ),
                      },
                    ]}
                  />
                )}
                <RegiaoRolavel
                  rotulo={`Divergências da página ${pagina}`}
                  className="overflow-x-auto"
                >
                  {tabelaDoPdf((paginas[pagina - 1] ?? []) as Linha[])}
                </RegiaoRolavel>
                {pagina === 2 && naoConferidos.length > 0 && (
                  <section aria-label="Documentos não conferidos" className="flex flex-col gap-2">
                    <h3 className="texto-titulo-bloco">Documentos não conferidos</h3>
                    <p className="texto-legenda text-grafite">
                      Não entram na conta dos documentos sem divergência.
                    </p>
                    <ul className="texto-tabela flex flex-col gap-1">
                      {naoConferidos.slice(0, 4).map((d) => (
                        <li key={d.id}>
                          {nome(d)}: {d.motivo ? textoDoMotivo[d.motivo] : ""}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {rodape(pagina)}
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <p className="texto-legenda max-w-prose text-grafite">
              Prévia da planilha, com duas abas de dados e a aba de rastreabilidade. As colunas são
              as da tela de divergências, na mesma ordem. A tabela rola na horizontal: role para ver
              Encontrado, Base legal e Versão.
            </p>
            <section aria-label="Aba Divergências" className="flex flex-col gap-2">
              <h2 className="texto-titulo-bloco">Aba “Divergências”</h2>
              <RegiaoRolavel rotulo="Prévia da aba Divergências" className="overflow-auto bg-papel">
                <table className="texto-tabela w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-borda">
                      {cabecalhoDaPlanilha.map((c) => (
                        <th
                          key={c}
                          scope="col"
                          className="texto-rotulo whitespace-nowrap px-3 py-2 text-grafite"
                        >
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.slice(0, 8).map((l) => (
                      <tr key={l.id} className="border-b border-divisor">
                        <td className="whitespace-nowrap px-3 py-1">{nome(l.documento)}</td>
                        <td className="texto-numero px-3 py-1 text-right">{l.item}</td>
                        <td className="px-3 py-1">{l.tipo}</td>
                        <td className="px-3 py-1">{l.gravidade}</td>
                        <td className="whitespace-nowrap px-3 py-1">{l.titulo}</td>
                        <td className="texto-codigo whitespace-nowrap px-3 py-1">{l.esperado}</td>
                        <td className="texto-codigo whitespace-nowrap px-3 py-1">{l.encontrado}</td>
                        <td className="whitespace-nowrap px-3 py-1">{l.base}</td>
                        <td className="texto-codigo px-3 py-1">{l.versao}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </RegiaoRolavel>
              <p className="texto-legenda text-grafite">
                Mostra 8 de <span className="texto-numero">{linhas.length}</span> linhas.
              </p>
            </section>
            <section aria-label="Aba Documentos" className="flex flex-col gap-2">
              <h2 className="texto-titulo-bloco">Aba “Documentos”</h2>
              <p className="texto-corpo max-w-prose text-grafite">
                Uma linha por documento, com situação, Versão das tabelas, motivo quando não
                conferido e valor total.{" "}
                <Link href={base} className={link}>
                  Ver na tela
                </Link>
              </p>
            </section>
            <section aria-label="Aba Rastreabilidade" className="flex flex-col gap-2">
              <h2 className="texto-titulo-bloco">Aba “Rastreabilidade”</h2>
              <BlocoRastreabilidade
                versao={versoes}
                extras={[
                  { rotulo: "Base legal", valor: "Por divergência, na coluna Base legal" },
                  {
                    rotulo: "Escritório",
                    valor: (
                      <span>
                        {conta.nomeEscritorio}, <span className="texto-codigo">{conta.crc}</span>
                      </span>
                    ),
                  },
                  {
                    rotulo: "Gerada em",
                    valor: <span className="texto-codigo">{formatarData(HOJE)}</span>,
                  },
                ]}
              />
            </section>
          </div>
        )}
      </RegiaoComEstados>
    </div>
  );
};
