"use client";

import Link from "next/link";
import { useState } from "react";
import type { Auditoria, DocumentoAuditado } from "../../dominio/auditoria";
import { HOJE } from "../../dominio/fixtures";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { Definicoes } from "../ui/definicoes";

// ---- DANFSe (78) --------------------------------------------------------------------------------

export const TelaDanfse = ({
  empresa,
  auditoria,
  documento: d,
  estado,
}: {
  empresa: EmpresaAtendida;
  auditoria: Auditoria;
  documento: DocumentoAuditado;
  estado: string;
}) => {
  const [gerando, setGerando] = useState(false);
  const [gerado, setGerado] = useState(false);
  const voltar = `/empresas/${empresa.id}/auditorias/${auditoria.id}?documento=${d.id}`;
  const servico = d.itens[0];
  const valor = (t: "CBS" | "IBS" | "IS") => d.valores.find((v) => v.tributo === t)?.destacado;
  const gerar = () => {
    setGerando(true);
    setTimeout(() => {
      setGerando(false);
      setGerado(true);
    }, 900);
  };
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo={`DANFSe da NFS-e ${d.numero}`}
        descricao="O PDF é gerado do XML recebido, com os valores que o XML destaca. Confira antes de enviar ao cliente."
        acoes={
          <>
            <Botao variante="primario" carregando={gerando} onClick={gerar}>
              Baixar o PDF
            </Botao>
            <Botao asChild variante="secundario">
              <Link href={voltar}>Voltar ao documento</Link>
            </Botao>
          </>
        }
      />
      {gerado && (
        <Aviso
          tom="sucesso"
          titulo={`PDF gerado: danfse-${d.numero}.pdf`}
          acao={
            <Botao variante="fantasma" onClick={() => setGerado(false)}>
              Dispensar
            </Botao>
          }
        >
          O DANFSe leva os valores do XML recebido, não os esperados pela Simulação.
        </Aviso>
      )}
      {d.divergencias.length > 0 && (
        <Aviso tom="aviso" titulo="Este documento tem divergências na Auditoria">
          O DANFSe mostra o que o XML destaca, inclusive os valores divergentes. Corrija o documento
          na origem antes de enviá-lo ao cliente.
        </Aviso>
      )}
      <RegiaoComEstados
        estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
        carregando={{ titulo: "Gerando o DANFSe", linhas: 6 }}
        vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
        erro={{
          titulo: "Não foi possível gerar o DANFSe",
          descricao:
            "O XML não pôde ser lido para o PDF. O relatório da Auditoria não foi alterado.",
          acao: {
            rotulo: "Tentar de novo",
            href: `/empresas/${empresa.id}/auditorias/${auditoria.id}/documentos/${d.id}/danfse`,
          },
        }}
      >
        <div className="bg-painel p-4">
          <p className="texto-legenda pb-3 text-grafite">
            Prévia ilustrativa. O leiaute oficial do DANFSe é o do padrão nacional da NFS-e; esta
            prévia mostra a informação, não o desenho final.
          </p>
          <article
            aria-label="Prévia do DANFSe"
            className="mx-auto flex w-full max-w-3xl flex-col gap-4 border border-borda bg-papel p-5"
          >
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-divisor pb-3">
              <div className="flex flex-col gap-1">
                <h2 className="texto-titulo-secao">DANFSe</h2>
                <p className="texto-legenda text-grafite">Documento Auxiliar da NFS-e</p>
              </div>
              <div
                aria-hidden="true"
                className="texto-legenda flex size-20 items-center justify-center border border-dashed border-borda p-1 text-center text-grafite"
              >
                QR Code
              </div>
            </header>
            <section aria-label="Identificação" className="flex flex-col gap-2">
              <h3 className="texto-titulo-bloco">Identificação</h3>
              <Definicoes
                itens={[
                  {
                    rotulo: "Número da NFS-e",
                    valor: <span className="texto-codigo">{d.numero}</span>,
                  },
                  {
                    rotulo: "Emissão",
                    valor: <span className="texto-codigo">{formatarData(d.emissao)}</span>,
                  },
                  {
                    rotulo: "Código de verificação",
                    valor: <span className="texto-codigo">{d.identificador}</span>,
                  },
                ]}
              />
            </section>
            <section aria-label="Prestador e tomador" className="flex flex-col gap-2">
              <h3 className="texto-titulo-bloco">Prestador e tomador</h3>
              <Definicoes
                itens={[
                  { rotulo: "Prestador", valor: empresa.razaoSocial },
                  {
                    rotulo: "CNPJ do prestador",
                    valor: <span className="texto-codigo">{empresa.cnpj}</span>,
                  },
                  { rotulo: "Município", valor: `${empresa.municipio}, ${empresa.uf}` },
                  { rotulo: "Tomador", valor: d.contraparte },
                ]}
              />
            </section>
            <section aria-label="Serviço" className="flex flex-col gap-2">
              <h3 className="texto-titulo-bloco">Serviço</h3>
              <Definicoes
                itens={[
                  { rotulo: "Descrição", valor: servico?.descricao ?? "" },
                  { rotulo: "NBS", valor: <span className="texto-codigo">{servico?.ncmNbs}</span> },
                  {
                    rotulo: "cClassTrib",
                    valor: <span className="texto-codigo">{servico?.cClassTrib}</span>,
                  },
                ]}
              />
            </section>
            <section aria-label="Valores" className="flex flex-col gap-2">
              <h3 className="texto-titulo-bloco">Valores destacados no XML</h3>
              <Definicoes
                itens={[
                  {
                    rotulo: "Valor do serviço",
                    valor: <span className="texto-numero">{formatarMoeda(d.valorTotal)}</span>,
                  },
                  {
                    rotulo: "CBS",
                    valor: (
                      <span className="texto-numero">
                        {valor("CBS") ? formatarMoeda(valor("CBS") as string) : "Não informado"}
                      </span>
                    ),
                  },
                  {
                    rotulo: "IBS",
                    valor: (
                      <span className="texto-numero">
                        {valor("IBS") ? formatarMoeda(valor("IBS") as string) : "Não informado"}
                      </span>
                    ),
                  },
                  {
                    rotulo: "Imposto Seletivo",
                    valor: (
                      <span className="texto-numero">
                        {valor("IS") ? formatarMoeda(valor("IS") as string) : "Não informado"}
                      </span>
                    ),
                  },
                ]}
              />
            </section>
            <footer className="border-t border-borda">
              {d.versao && (
                <BlocoRastreabilidade
                  versao={d.versao}
                  extras={[
                    {
                      rotulo: "Gerado em",
                      valor: <span className="texto-codigo">{formatarData(HOJE)}</span>,
                    },
                    {
                      rotulo: "Origem",
                      valor: `XML recebido na Auditoria ${auditoria.numero}`,
                    },
                  ]}
                />
              )}
            </footer>
          </article>
        </div>
      </RegiaoComEstados>
    </div>
  );
};
