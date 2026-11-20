"use client";

import Link from "next/link";
import {
  type DocumentoAuditado,
  type ItemDoDocumento,
  rotuloDoTipo,
  textoDoMotivo,
} from "../../dominio/auditoria";
import { diferencaDecimal, formatarData, formatarMoeda } from "../../dominio/formatar";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { TeclaDeTela } from "../painel/atalho-visivel";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { LinkBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { IconeVerificar } from "../ui/icones";
import { RegiaoRolavel } from "../ui/regiao-rolavel";
import { SeloEstado } from "../ui/selo-estado";
import { SeloGravidade } from "../ui/selo-gravidade";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { link, ResultadoDoItem, Secao, SeloDaSituacao } from "./comum";

export const chaveDoItem = (i: Pick<ItemDoDocumento, "descricao" | "ncmNbs">) =>
  `${i.descricao}|${i.ncmNbs}`;

const nomeDoDocumento = (d: DocumentoAuditado) =>
  `${rotuloDoTipo[d.tipo]} ${d.numero}${d.serie ? `, série ${d.serie}` : ""}`;

// Painel do documento (U3, `?documento=`): o que a Auditoria achou num documento, na ordem em que o
// contador confere: situação e rastreabilidade na primeira dobra, depois estrutura, itens, valores,
// divergências e o XML recebido. As ações ficam no alto, perto do que o contador acabou de ler.
export const PainelDoDocumento = ({
  documento: d,
  auditoriaId,
  empresa,
  adicionados,
  aoAdicionar,
  navegacao,
}: {
  documento: DocumentoAuditado;
  auditoriaId: string;
  empresa: EmpresaAtendida;
  adicionados: ReadonlySet<string>;
  aoAdicionar: (chaves: string[]) => void;
  // Documento anterior e próximo da lista, com `k` e `j` (volume: dezenas a centenas de documentos).
  navegacao?: { posicao: number; total: number; anterior?: () => void; proximo?: () => void };
}) => {
  const base = `/empresas/${empresa.id}`;
  const fora = d.itens.filter((i) => i.situacao === "fora-do-catalogo");
  const paraAdicionar = fora.filter((i) => !adicionados.has(chaveDoItem(i)));
  const afetados = d.itens.filter((i) => i.afetadoPorVersaoId);
  const confirmadas = d.itens.filter((i) => i.esperado);

  const colunasItens: Coluna<ItemDoDocumento>[] = [
    {
      id: "item",
      titulo: "Item do documento",
      celula: (i) => (
        <span className="flex flex-col gap-0.5">
          <span>
            <span className="texto-numero">{i.numero}.</span> {i.descricao}
          </span>
          {i.itemId && (
            <Link href={`${base}/itens/${i.itemId}`} className={`${link} texto-legenda`}>
              Abrir o Item no catálogo
            </Link>
          )}
        </span>
      ),
    },
    {
      id: "resultado",
      titulo: "Resultado",
      celula: (i) => <ResultadoDoItem situacao={i.situacao} />,
    },
    {
      id: "encontrado",
      titulo: "cClassTrib encontrado",
      tipo: "codigo",
      celula: (i) => i.cClassTrib,
    },
    {
      id: "esperado",
      titulo: "cClassTrib esperado",
      tipo: "codigo",
      celula: (i) => i.esperado?.cClassTrib ?? "Nenhum",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {navegacao && (
        <div className="flex flex-wrap items-center gap-2">
          <Botao
            variante="secundario"
            disabled={!navegacao.anterior}
            onClick={navegacao.anterior}
            aria-keyshortcuts="k"
          >
            Anterior <TeclaDeTela>k</TeclaDeTela>
          </Botao>
          <Botao
            variante="secundario"
            disabled={!navegacao.proximo}
            onClick={navegacao.proximo}
            aria-keyshortcuts="j"
          >
            Próximo <TeclaDeTela>j</TeclaDeTela>
          </Botao>
          <span role="status" className="texto-legenda text-grafite">
            Documento <span className="texto-numero">{navegacao.posicao}</span> de{" "}
            <span className="texto-numero">{navegacao.total}</span> da página
          </span>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h2 className="texto-titulo-bloco">{nomeDoDocumento(d)}</h2>
        <p className="texto-legenda text-grafite">
          {d.contraparte}, emitido em{" "}
          <span className="texto-codigo">{formatarData(d.emissao)}</span>
          {d.valorTotal !== "0.00" ? (
            <>
              , total <span className="texto-numero">{formatarMoeda(d.valorTotal)}</span>
            </>
          ) : null}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <SeloDaSituacao situacao={d.situacao} />
          {!d.versao && (
            <span className="texto-rotulo inline-flex items-center rounded-sm border border-dashed border-borda px-2 py-0.5">
              Sem Versão das tabelas na data do documento
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {paraAdicionar.length > 0 && (
            <Botao
              variante="secundario"
              onClick={() => aoAdicionar(paraAdicionar.map(chaveDoItem))}
            >
              Adicionar {paraAdicionar.length === 1 ? "o Item" : `${paraAdicionar.length} Itens`} ao
              catálogo
            </Botao>
          )}
          {d.tipo === "nfse" && d.situacao !== "falhou" && (
            <Botao asChild variante="secundario">
              <Link href={`${base}/auditorias/${auditoriaId}/documentos/${d.id}/danfse`}>
                Gerar DANFSe
              </Link>
            </Botao>
          )}
        </div>
      </div>

      {d.situacao === "nao-conferido" && d.motivo && (
        <Aviso tom="aviso" titulo="Documento não conferido">
          {textoDoMotivo[d.motivo]} Ele não entra na conta dos documentos sem divergência.
          {d.motivo === "sem-classificacao-confirmada" &&
            " Um documento é conferido por inteiro: enquanto um Item não tiver Classificação confirmada, os outros Itens também ficam sem comparação."}
        </Aviso>
      )}
      {d.situacao === "falhou" && (
        <Aviso tom="erro" titulo="Não foi possível processar este documento">
          O processamento falhou antes do fim. Use “Repetir só os que falharam” na Auditoria.
        </Aviso>
      )}
      {fora.length > 0 && paraAdicionar.length === 0 && (
        <Aviso tom="sucesso" titulo="Adicionado ao catálogo como sugerida">
          Confirme a Classificação em{" "}
          <Link href={`${base}/itens?estado=sugerida`} className={link}>
            Itens sugeridos
          </Link>{" "}
          e refaça a Auditoria.
        </Aviso>
      )}

      {d.versao && (
        <BlocoRastreabilidade
          versao={d.versao}
          extras={[
            ...(d.divergencias.length
              ? [{ rotulo: "Base legal", valor: "Por divergência, na lista abaixo" }]
              : []),
            ...(confirmadas.length
              ? [
                  {
                    rotulo: "Classificações usadas",
                    valor: (
                      <span className="flex flex-col gap-0.5">
                        {confirmadas.map((i) => (
                          <span key={i.numero} className="[overflow-wrap:anywhere]">
                            Item {i.numero}, confirmada por {i.esperado?.confirmadaPor}, em{" "}
                            <span className="texto-codigo">
                              {formatarData(i.esperado?.confirmadaEm ?? "")}
                            </span>
                          </span>
                        ))}
                      </span>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}

      {afetados.length > 0 && (
        <Aviso
          tom="aviso"
          titulo={`A Versão ${afetados[0]?.afetadoPorVersaoId} afeta ${afetados.length === 1 ? "um Item confirmado" : `${afetados.length} Itens confirmados`} deste documento`}
        >
          A comparação usa a Classificação como está confirmada. Revise o Item no catálogo antes de
          corrigir o documento.
        </Aviso>
      )}

      <Secao titulo="Estrutura, XSD" nivel={3}>
        {d.problemasDeEstrutura.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {d.problemasDeEstrutura.map((p) => (
              <li key={p.caminho} className="flex flex-col gap-0.5">
                <span className="texto-corpo">{p.mensagem}</span>
                <span className="texto-codigo break-all text-grafite">{p.caminho}</span>
              </li>
            ))}
          </ul>
        ) : d.motivo === "xml-mal-formado" ? (
          <p className="texto-corpo">O arquivo não é um XML bem formado e não pôde ser lido.</p>
        ) : d.situacao === "falhou" ? (
          <p className="texto-corpo text-grafite">Não verificada: o processamento falhou.</p>
        ) : (
          <p className="texto-corpo inline-flex items-center gap-2">
            <IconeVerificar width={14} height={14} className="text-sucesso-texto" />O XML está de
            acordo com o esquema (XSD).
          </p>
        )}
      </Secao>

      {d.itens.length > 0 && (
        <Secao titulo="Itens do documento" nivel={3}>
          <TabelaDensa
            rotulo="Itens do documento comparados com a Classificação confirmada"
            colunas={colunasItens}
            linhas={d.itens}
            idDa={(i) => String(i.numero)}
            rotuloDaLinha={(i) => `Item ${i.numero}`}
            alturaMaxima="max-h-none"
          />
          {fora.length > 0 && (
            <ul className="flex flex-col gap-2">
              {fora.map((i) => (
                <li key={i.numero} className="flex flex-col gap-1 bg-papel px-3 py-2">
                  <span className="texto-rotulo">Item {i.numero}, fora do catálogo</span>
                  <span className="texto-legenda text-grafite">
                    Classificação sugerida: cClassTrib{" "}
                    <span className="texto-codigo">{i.sugestao?.cClassTrib}</span>, CST{" "}
                    <span className="texto-codigo">{i.sugestao?.cst}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <SeloEstado estado="sugerida" origem={i.sugestao?.origem} />
                    {i.sugestao && <LinkBaseLegal {...i.sugestao.baseLegal} />}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Secao>
      )}

      {d.valores.length > 0 ? (
        <Secao titulo="Valores de CBS, IBS e IS" nivel={3}>
          <TabelaDensa
            rotulo="Valores destacados comparados com a Simulação esperada"
            colunas={
              [
                { id: "tributo", titulo: "Tributo", celula: (v) => v.tributo },
                {
                  id: "diferenca",
                  titulo: "Diferença",
                  tipo: "numero",
                  celula: (v) => {
                    const dif = diferencaDecimal(v.destacado, v.esperado);
                    return dif.sentido === 0
                      ? "Sem diferença"
                      : `${dif.sentido < 0 ? "menos " : "mais "}${formatarMoeda(dif.texto)}`;
                  },
                },
                {
                  id: "destacado",
                  titulo: "Destacado",
                  tipo: "numero",
                  celula: (v) => formatarMoeda(v.destacado),
                },
                {
                  id: "esperado",
                  titulo: "Esperado",
                  tipo: "numero",
                  celula: (v) => formatarMoeda(v.esperado),
                },
              ] satisfies Coluna<DocumentoAuditado["valores"][number]>[]
            }
            linhas={d.valores}
            idDa={(v) => v.tributo}
            rotuloDaLinha={(v) => v.tributo}
            alturaMaxima="max-h-none"
          />
        </Secao>
      ) : (
        <Secao titulo="Valores de CBS, IBS e IS" nivel={3}>
          <p className="texto-corpo text-grafite">
            {d.problemasDeEstrutura.length
              ? "Não comparados: o XML precisa passar no XSD primeiro."
              : "Não comparados: o documento não foi conferido."}
          </p>
        </Secao>
      )}

      <Secao titulo={`Divergências (${d.divergencias.length})`} nivel={3}>
        {d.divergencias.length === 0 ? (
          <p className="texto-corpo text-grafite">
            {d.situacao === "conforme"
              ? "Nenhuma divergência: estrutura, Classificação e valores conferem."
              : "Nenhuma divergência apontada, porque o documento não foi conferido."}
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {d.divergencias.map((v) => (
              <li key={v.id} className="flex flex-col gap-2 border-b border-divisor pb-3">
                <p className="flex flex-wrap items-center gap-2">
                  <SeloGravidade gravidade={v.gravidade} />
                  <span className="texto-rotulo">{v.titulo}</span>
                </p>
                <Definicoes
                  itens={[
                    {
                      rotulo: "Esperado",
                      valor: (
                        <span className="texto-codigo [overflow-wrap:anywhere]">{v.esperado}</span>
                      ),
                    },
                    {
                      rotulo: "Encontrado",
                      valor: (
                        <span className="texto-codigo [overflow-wrap:anywhere]">
                          {v.encontrado}
                        </span>
                      ),
                    },
                    { rotulo: "Base legal", valor: <LinkBaseLegal {...v.baseLegal} /> },
                    {
                      rotulo: "Versão",
                      valor: <span className="texto-codigo">{d.versao?.id}</span>,
                    },
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao titulo="XML recebido" nivel={3}>
        <RegiaoRolavel
          rotulo="Trecho do XML recebido"
          className="max-h-72 overflow-auto bg-papel p-3"
        >
          <pre className="texto-codigo whitespace-pre text-tinta">{d.xml}</pre>
        </RegiaoRolavel>
        <p className="texto-legenda text-grafite">
          {d.tipo === "nfe" ? "Chave de acesso" : "Código de verificação"}:{" "}
          <span className="texto-codigo break-all">{d.identificador}</span>
        </p>
      </Secao>
    </div>
  );
};
