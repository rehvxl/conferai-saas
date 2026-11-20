"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type Auditoria,
  type DocumentoAuditado,
  type Gravidade,
  type ItemDesconhecido,
  maiorGravidade,
  type ResumoDaAuditoria,
  rotuloDaGravidade,
  rotuloDoTipo,
  rotuloDoTipoDeDivergencia,
  type SituacaoDoDocumento,
  type TipoDeDivergencia,
} from "../../dominio/auditoria";
import type { LinhaDeDivergencia } from "../../dominio/fonte-auditoria";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { EmpresaAtendida, VersaoDasTabelas } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { link, Secao, SeloDaSituacao } from "../auditoria/comum";
import { PainelDoDocumento } from "../auditoria/painel-do-documento";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { LinkBaseLegal } from "../ui/citacao-base-legal";
import { FaixaTarefa } from "../ui/faixa-tarefa";
import { FiltroEstados } from "../ui/filtro-estados";
import { IconeARevisar, IconeDivergente, IconeInfo } from "../ui/icones";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { PainelMestreDetalhe } from "../ui/mestre-detalhe";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { Paginacao } from "../ui/paginacao";
import { SeloEstado } from "../ui/selo-estado";
import { SeloGravidade } from "../ui/selo-gravidade";
import { type Coluna, type Ordenacao, proximaOrdenacao, TabelaDensa } from "../ui/tabela";
import { ProvedorToasts, ToastTarefa, ViewportToasts } from "../ui/toast-tarefa";

type Pagina<T> = { linhas: T[]; total: number; pagina: number; paginas: number };
export type Visao = "documentos" | "divergencias" | "itens";

const iconesDeGravidade = {
  alta: <IconeDivergente width={14} height={14} />,
  media: <IconeARevisar width={14} height={14} />,
  baixa: <IconeInfo width={14} height={14} />,
} as const;

// ---- U3 Relatório de Auditoria -----------------------------------------------------------------

export const RelatorioDeAuditoria = ({
  empresa,
  auditoria,
  resumo,
  desconhecidos,
  visao,
  documentos,
  divergencias,
  documentoAberto,
  params,
  estado,
  versaoVigente,
}: {
  empresa: EmpresaAtendida;
  auditoria: Auditoria;
  resumo: ResumoDaAuditoria;
  desconhecidos: ItemDesconhecido[];
  visao: Visao;
  documentos: Pagina<DocumentoAuditado>;
  divergencias: Pagina<LinhaDeDivergencia>;
  documentoAberto: DocumentoAuditado | null;
  params: Params;
  estado: string;
  versaoVigente: VersaoDasTabelas;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/auditorias/${auditoria.id}`;
  const [menuAberto, setMenuAberto] = useState(false);
  const [adicionados, setAdicionados] = useState<ReadonlySet<string>>(new Set());
  const [selecionados, setSelecionados] = useState<ReadonlySet<string>>(new Set());
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [repetindo, setRepetindo] = useState(false);
  const emProcessamento = auditoria.situacao === "em-processamento";

  // Em processamento (79): o protótipo avança sozinho em `?simular=concluindo` para mostrar o aviso ao
  // terminar. Não gera os documentos que faltam: a lista segue com os já conferidos.
  const [feitos, setFeitos] = useState(auditoria.processados);
  const concluiu = emProcessamento && feitos >= auditoria.totalDocumentos;
  useEffect(() => {
    if (!emProcessamento || estado !== "concluindo") return;
    const t = setInterval(() => setFeitos((n) => Math.min(n + 6, auditoria.totalDocumentos)), 500);
    return () => clearInterval(t);
  }, [emProcessamento, estado, auditoria.totalDocumentos]);
  const [toastAberto, setToastAberto] = useState(true);

  const filtro = {
    gravidade: typeof params.gravidade === "string" ? (params.gravidade as Gravidade) : undefined,
    tipo: typeof params.tipo === "string" ? (params.tipo as TipoDeDivergencia) : undefined,
    situacao:
      typeof params.situacao === "string" ? (params.situacao as SituacaoDoDocumento) : undefined,
  };
  const filtrado = !!(filtro.gravidade || filtro.tipo || filtro.situacao);
  const href = (mudar: Record<string, string | undefined>) =>
    montarUrl(base, params, { ...mudar, documento: undefined, pagina: undefined });
  const abrir = (id: string) => router.push(montarUrl(base, params, { documento: id }));
  const fechar = () => router.replace(montarUrl(base, params, { documento: undefined }));
  useAtalho("e", () => setMenuAberto(true), { shift: true, habilitado: !emProcessamento });

  const adicionar = (chaves: string[]) => {
    const novos = chaves.filter((c) => !adicionados.has(c));
    if (!novos.length) return;
    setAdicionados(new Set([...adicionados, ...novos]));
    setSelecionados(new Set());
    setMensagem(
      `${novos.length} ${novos.length === 1 ? "Item adicionado" : "Itens adicionados"} ao catálogo de ${empresa.nomeCurto} como ${novos.length === 1 ? "sugerido" : "sugeridos"}. Confirme as Classificações em Itens e refaça a Auditoria para conferir os documentos que ficaram sem conferência.`,
    );
  };

  const aberto = !!documentoAberto;
  const ids = documentos.linhas.map((d) => d.id);
  const posicao = documentoAberto ? ids.indexOf(documentoAberto.id) : -1;
  const irPara = (delta: number) => {
    const alvo = ids[posicao + delta];
    if (alvo) router.replace(montarUrl(base, params, { documento: alvo }), { scroll: false });
  };
  const navegavel = aberto && visao === "documentos" && posicao >= 0;
  useAtalho("j", () => irPara(1), { habilitado: navegavel });
  useAtalho("k", () => irPara(-1), { habilitado: navegavel });
  const total = resumo.documentos;
  const totalDivergencias =
    resumo.porGravidade.alta + resumo.porGravidade.media + resumo.porGravidade.baixa;
  const regiaoDaLista: "carregando" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro"
      ? estado
      : (visao === "documentos" ? documentos.total : divergencias.total) === 0
        ? "vazio-filtro"
        : "completo";

  // ---- Colunas -----------------------------------------------------------------------------------
  const ordem = typeof params.ordem === "string" ? params.ordem : "gravidade";
  const ordenacao: Ordenacao = {
    coluna: ordem.replace("-", ""),
    sentido: ordem.startsWith("-") ? "desc" : "asc",
  };
  const ordenar = (coluna: string) => {
    const prox = proximaOrdenacao(ordenacao, coluna);
    const valor = prox ? `${prox.sentido === "desc" ? "-" : ""}${prox.coluna}` : undefined;
    router.replace(
      montarUrl(base, params, {
        ordem: valor === "gravidade" ? undefined : valor,
        pagina: undefined,
      }),
    );
  };

  const nomeDoDocumento = (d: DocumentoAuditado) => (
    <Link
      href={montarUrl(base, params, { documento: d.id })}
      scroll={false}
      className={`${link} whitespace-nowrap`}
    >
      {rotuloDoTipo[d.tipo]} <span className="texto-codigo">{d.numero}</span>
    </Link>
  );

  const semConferencia = (d: DocumentoAuditado) =>
    d.situacao === "nao-conferido" || d.situacao === "falhou";
  const todasColunasDocumentos: Coluna<DocumentoAuditado>[] = [
    { id: "numero", titulo: "Documento", ordenavel: true, celula: nomeDoDocumento },
    { id: "situacao", titulo: "Situação", celula: (d) => <SeloDaSituacao situacao={d.situacao} /> },
    {
      id: "gravidade",
      titulo: "Maior gravidade",
      ordenavel: true,
      celula: (d) => {
        const g = maiorGravidade(d);
        return g ? (
          <SeloGravidade gravidade={g} />
        ) : (
          <span className="text-grafite">{semConferencia(d) ? "Sem conferência" : "Nenhuma"}</span>
        );
      },
    },
    {
      id: "divergencias",
      titulo: "Divergências",
      tipo: "numero",
      celula: (d) =>
        semConferencia(d) ? (
          <>
            <span aria-hidden="true">{"\u2013"}</span>
            <span className="sr-only">Sem conferência</span>
          </>
        ) : (
          d.divergencias.length
        ),
    },
    {
      id: "emissao",
      titulo: "Emissão",
      tipo: "codigo",
      ordenavel: true,
      celula: (d) => formatarData(d.emissao),
    },
    {
      id: "versao",
      titulo: "Versão",
      tipo: "codigo",
      celula: (d) => d.versao?.id ?? "Sem Versão",
    },
    {
      id: "valor",
      titulo: "Valor total",
      tipo: "numero",
      celula: (d) => (d.valorTotal === "0.00" ? "Sem valor" : formatarMoeda(d.valorTotal)),
    },
  ];
  const colunasDocumentos = aberto
    ? todasColunasDocumentos.filter((c) => ["numero", "situacao", "gravidade"].includes(c.id))
    : todasColunasDocumentos;

  const todasColunasDivergencias: Coluna<LinhaDeDivergencia>[] = [
    {
      id: "documento",
      titulo: "Documento",
      celula: (l) => nomeDoDocumento(l.documento),
    },
    {
      id: "item",
      titulo: "Item",
      celula: (l) =>
        l.divergencia.itemNumero ? (
          <span className="texto-numero">{l.divergencia.itemNumero}</span>
        ) : (
          "Todo o documento"
        ),
    },
    {
      id: "tipo",
      titulo: "Tipo",
      celula: (l) => rotuloDoTipoDeDivergencia[l.divergencia.tipo],
    },
    {
      id: "gravidade",
      titulo: "Gravidade",
      celula: (l) => <SeloGravidade gravidade={l.divergencia.gravidade} />,
    },
    {
      id: "titulo",
      titulo: "Divergência",
      celula: (l) => <span className="block min-w-56">{l.divergencia.titulo}</span>,
    },
    {
      id: "esperado",
      titulo: "Esperado",
      celula: (l) => (
        <span className="texto-codigo [overflow-wrap:anywhere]">{l.divergencia.esperado}</span>
      ),
    },
    {
      id: "encontrado",
      titulo: "Encontrado",
      celula: (l) => (
        <span className="texto-codigo [overflow-wrap:anywhere]">{l.divergencia.encontrado}</span>
      ),
    },
    {
      id: "base",
      titulo: "Base legal",
      celula: (l) => <LinkBaseLegal {...l.divergencia.baseLegal} />,
    },
  ];
  const colunasDivergencias = aberto
    ? todasColunasDivergencias.filter((c) => ["documento", "gravidade", "titulo"].includes(c.id))
    : todasColunasDivergencias;

  const pendentes = desconhecidos.filter((i) => !adicionados.has(i.chave));
  const aSelecionar = [...selecionados].filter((c) => !adicionados.has(c));
  const colunasDesconhecidos: Coluna<ItemDesconhecido>[] = [
    {
      id: "descricao",
      titulo: "Item do documento",
      celula: (i) => i.descricao,
    },
    { id: "ncm", titulo: "NCM ou NBS", tipo: "codigo", celula: (i) => i.ncmNbs },
    {
      id: "documentos",
      titulo: "Aparece em",
      celula: (i) => (
        <span className="flex flex-wrap gap-x-2">
          {i.documentos.map((d) => (
            <Link
              key={d.id}
              href={montarUrl(base, params, { documento: d.id, visao: undefined })}
              className={link}
            >
              {d.rotulo}
            </Link>
          ))}
        </span>
      ),
    },
    {
      id: "sugestao",
      titulo: "Classificação sugerida",
      celula: (i) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className="texto-codigo">{i.sugestao.cClassTrib}</span>
          <SeloEstado estado="sugerida" origem={i.sugestao.origem} />
        </span>
      ),
    },
    {
      id: "base",
      titulo: "Base legal",
      celula: (i) => <LinkBaseLegal {...i.sugestao.baseLegal} />,
    },
    {
      id: "situacao",
      titulo: "No catálogo",
      celula: (i) =>
        adicionados.has(i.chave) ? (
          <Link href={`/empresas/${empresa.id}/itens?estado=sugerida`} className={link}>
            Adicionado como sugerido
          </Link>
        ) : (
          "Ainda não"
        ),
    },
  ];

  const versoesDoBloco = resumo.versoes.map((v) => ({ ...v.versao, documentos: v.documentos }));
  const naoProcessados = resumo.situacoes.falhou;

  const lista = (
    <div className="flex min-w-0 flex-col gap-3">
      {visao === "documentos" ? (
        <TabelaDensa
          rotulo="Tabela de documentos da Auditoria"
          colunas={colunasDocumentos}
          linhas={regiaoDaLista === "completo" ? documentos.linhas : []}
          idDa={(d) => d.id}
          rotuloDaLinha={(d) => `${rotuloDoTipo[d.tipo]} ${d.numero}`}
          ordenacao={ordenacao}
          aoOrdenar={ordenar}
          aoAbrir={(d) => abrir(d.id)}
          alturaMaxima="max-h-none"
          regiao={
            regiaoDaLista === "completo" ? undefined : (
              <RegiaoDaLista regiao={regiaoDaLista} base={base} />
            )
          }
        />
      ) : (
        <TabelaDensa
          rotulo="Tabela de divergências por documento e item"
          colunas={colunasDivergencias}
          linhas={regiaoDaLista === "completo" ? divergencias.linhas : []}
          idDa={(l) => l.divergencia.id}
          rotuloDaLinha={(l) => l.divergencia.titulo}
          aoAbrir={(l) => abrir(l.documento.id)}
          alturaMaxima="max-h-none"
          regiao={
            regiaoDaLista === "completo" ? undefined : (
              <RegiaoDaLista regiao={regiaoDaLista} base={base} />
            )
          }
        />
      )}
      {regiaoDaLista === "completo" && (
        <Paginacao
          pagina={(visao === "documentos" ? documentos : divergencias).pagina}
          paginas={(visao === "documentos" ? documentos : divergencias).paginas}
          hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : n })}
        />
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo={`Auditoria ${auditoria.numero}`}
        descricao={
          <>
            {empresa.razaoSocial}, documentos emitidos de{" "}
            <span className="texto-codigo">{formatarData(auditoria.periodoDe)}</span> a{" "}
            <span className="texto-codigo">{formatarData(auditoria.periodoAte)}</span>,{" "}
            <span className="texto-numero">{auditoria.totalDocumentos}</span> documentos
          </>
        }
        acoes={
          <>
            {!emProcessamento && (
              <Botao asChild variante="secundario">
                <Link href={`/empresas/${empresa.id}/auditorias/nova?refazer=${auditoria.id}`}>
                  Refazer a Auditoria
                </Link>
              </Botao>
            )}
            <MenuSuspenso
              rotulo="Exportar"
              alinhar="end"
              atalhoDoGatilho="Shift+E"
              aberto={menuAberto}
              aoMudarAberto={setMenuAberto}
              gatilho={
                <>
                  Exportar <Tecla>Shift E</Tecla>
                </>
              }
              itens={
                emProcessamento
                  ? [{ rotulo: "Disponível quando a Auditoria concluir", desabilitado: true }]
                  : [
                      {
                        rotulo: "PDF, com o bloco de rastreabilidade em cada página",
                        href: `${base}/exportar?formato=pdf`,
                      },
                      {
                        rotulo: "Planilha, com as colunas da tela",
                        href: `${base}/exportar?formato=planilha`,
                      },
                    ]
              }
            />
          </>
        }
      />

      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas
          ultimaSincronizacao="12/11/2026"
          versaoId={resumo.versoes[0]?.versao.id ?? versaoVigente.id}
        />
      )}
      {emProcessamento && !concluiu && (
        <FaixaTarefa
          titulo="Conferindo os documentos"
          feitos={feitos}
          total={auditoria.totalDocumentos}
          unidade="documentos"
          versaoRotulo="Versões das tabelas, a vigente na data de cada documento:"
          versaoId={resumo.versoes.map((v) => v.versao.id).join(", ")}
        >
          <p className="texto-legenda text-grafite">
            Os documentos já conferidos estão abaixo e podem ser abertos agora. Exportar fica
            disponível quando a Auditoria concluir.
          </p>
        </FaixaTarefa>
      )}
      {concluiu && (
        <Aviso
          tom="sucesso"
          titulo={`Auditoria ${auditoria.numero} concluída: ${auditoria.totalDocumentos} documentos conferidos`}
          acao={
            <Botao asChild variante="secundario">
              <Link href="/avisos">Ver em Avisos</Link>
            </Botao>
          }
        >
          O aviso fica em Avisos e, no app, chega como notificação. Neste protótipo, a lista abaixo
          mostra só os documentos de exemplo.
        </Aviso>
      )}
      {auditoria.situacao === "concluida-com-erros" && (
        <Aviso
          tom="erro"
          titulo={`${naoProcessados} documentos não foram processados`}
          acao={
            <Botao
              variante="secundario"
              carregando={repetindo}
              onClick={() => {
                setRepetindo(true);
                setTimeout(() => {
                  setRepetindo(false);
                  setMensagem(
                    `Os ${naoProcessados} documentos foram enviados de novo. Você pode sair desta tela, avisamos em Avisos ao concluir.`,
                  );
                }, 900);
              }}
            >
              Repetir só os que falharam
            </Botao>
          }
        >
          Eles não entram na conta de nenhuma situação abaixo. Os outros documentos foram conferidos
          normalmente.
        </Aviso>
      )}
      {mensagem && (
        <Aviso
          tom="sucesso"
          titulo={mensagem}
          acao={
            <div className="flex flex-wrap gap-2">
              {adicionados.size > 0 && (
                <Botao asChild variante="secundario">
                  <Link href={`/empresas/${empresa.id}/itens?estado=sugerida`}>
                    Ver os Itens sugeridos
                  </Link>
                </Botao>
              )}
              <Botao variante="fantasma" onClick={() => setMensagem(null)}>
                Dispensar
              </Botao>
            </div>
          }
        />
      )}

      {/* Rastreabilidade na primeira dobra (6.10): a Versão de cada documento, e quantos usam cada uma. */}
      {versoesDoBloco.length > 0 && (
        <BlocoRastreabilidade
          className={aberto ? "max-lg:hidden" : undefined}
          versao={versoesDoBloco}
          extras={[
            { rotulo: "Base legal", valor: "Por divergência, na lista e no painel do documento" },
            {
              rotulo: "Classificações usadas",
              valor: `Confirmadas no catálogo de ${empresa.nomeCurto}`,
            },
          ]}
        />
      )}

      <section
        aria-label="Resumo da Auditoria"
        className={`flex flex-col gap-3 ${aberto ? "max-lg:hidden" : ""}`}
      >
        <div className="flex flex-col gap-1">
          <p className="texto-rotulo text-grafite">
            Documentos por situação, <span className="texto-numero">{total}</span> no relatório
          </p>
          <FiltroEstados
            rotulo="Documentos por situação"
            opcoes={[
              {
                rotulo: "Todos",
                contagem: total,
                href: href({ situacao: undefined, visao: "documentos" }),
                ativo: !filtro.situacao && visao !== "itens",
              },
              ...(["divergente", "conforme", "nao-conferido", "falhou"] as const)
                .filter((s) => s !== "falhou" || naoProcessados > 0)
                .map((s) => ({
                  rotulo:
                    s === "divergente"
                      ? "Com divergência"
                      : s === "conforme"
                        ? "Sem divergência"
                        : s === "nao-conferido"
                          ? "Não conferidos"
                          : "Não processados",
                  contagem: resumo.situacoes[s],
                  href: href({ situacao: s, visao: "documentos" }),
                  ativo: filtro.situacao === s,
                })),
            ]}
          />
          <p className="texto-legenda max-w-prose text-grafite">
            Documentos não conferidos (sem Classificação confirmada, sem Versão na data ou com XML
            ilegível) nunca entram na conta dos documentos sem divergência.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <div className="flex flex-col gap-1">
            <p className="texto-rotulo text-grafite">
              Divergências por gravidade, <span className="texto-numero">{totalDivergencias}</span>{" "}
              no relatório
            </p>
            <FiltroEstados
              rotulo="Divergências por gravidade"
              opcoes={(["alta", "media", "baixa"] as const).map((g) => ({
                rotulo: rotuloDaGravidade[g],
                contagem: resumo.porGravidade[g],
                icone: iconesDeGravidade[g],
                href: href({
                  gravidade: filtro.gravidade === g ? undefined : g,
                  visao: visao === "itens" ? "documentos" : undefined,
                }),
                ativo: filtro.gravidade === g,
              }))}
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="texto-rotulo text-grafite">
              Divergências por tipo, <span className="texto-numero">{totalDivergencias}</span> no
              relatório
            </p>
            <FiltroEstados
              rotulo="Divergências por tipo"
              opcoes={(["estrutura", "classificacao", "valores"] as const).map((t) => ({
                rotulo: rotuloDoTipoDeDivergencia[t],
                contagem: resumo.porTipo[t],
                href: href({
                  tipo: filtro.tipo === t ? undefined : t,
                  visao: visao === "itens" ? "documentos" : undefined,
                }),
                ativo: filtro.tipo === t,
              }))}
            />
          </div>
        </div>
        {filtrado && (
          <p className="texto-legenda">
            <Link
              href={href({ gravidade: undefined, tipo: undefined, situacao: undefined })}
              replace
              className={link}
            >
              Limpar filtros
            </Link>
          </p>
        )}
      </section>

      <NavegacaoAbas
        className={aberto ? "max-lg:hidden" : undefined}
        rotulo="Visões do relatório"
        abas={[
          {
            href: montarUrl(base, params, {
              visao: undefined,
              documento: undefined,
              pagina: undefined,
            }),
            rotulo: "Documentos",
            contagem: documentos.total,
            atual: visao === "documentos",
          },
          {
            href: montarUrl(base, params, {
              visao: "divergencias",
              documento: undefined,
              pagina: undefined,
            }),
            rotulo: "Divergências",
            contagem: divergencias.total,
            atual: visao === "divergencias",
          },
          {
            href: montarUrl(base, params, {
              visao: "itens",
              documento: undefined,
              pagina: undefined,
            }),
            rotulo: "Itens fora do catálogo",
            contagem: desconhecidos.length,
            atual: visao === "itens",
          },
        ]}
      />

      {visao === "itens" ? (
        <Secao titulo="Itens fora do catálogo">
          <p className="texto-corpo max-w-xl text-grafite">
            Itens que apareceram nos documentos e não existem no catálogo de {empresa.nomeCurto}.
            Adicione-os com a Classificação sugerida por esta Auditoria; a decisão de confirmar é
            sua, em Itens.
          </p>
          <RegiaoComEstados
            estado={
              estado === "carregando" || estado === "erro"
                ? estado
                : desconhecidos.length
                  ? "completo"
                  : "vazio"
            }
            carregando={{ titulo: "Carregando os Itens fora do catálogo", linhas: 3 }}
            vazio={{
              titulo: "Todos os Itens dos documentos estão no catálogo",
              descricao: "Nenhum documento trouxe Item desconhecido.",
              acao: { rotulo: "Ver os documentos", href: base },
            }}
            erro={{
              titulo: "Não foi possível carregar os Itens fora do catálogo",
              descricao: "O servidor não respondeu. Nada foi adicionado.",
              acao: { rotulo: "Tentar de novo", href: `${base}?visao=itens` },
            }}
          >
            <TabelaDensa
              rotulo="Itens fora do catálogo"
              colunas={colunasDesconhecidos}
              linhas={desconhecidos}
              idDa={(i) => i.chave}
              rotuloDaLinha={(i) => i.descricao}
              selecionadas={selecionados}
              aoSelecionar={setSelecionados}
              alturaMaxima="max-h-none"
            />
            <div className="flex flex-wrap items-center gap-3">
              <Botao
                variante="primario"
                disabled={aSelecionar.length === 0}
                onClick={() => adicionar(aSelecionar)}
              >
                Adicionar{" "}
                {aSelecionar.length > 0
                  ? `${aSelecionar.length} ${aSelecionar.length === 1 ? "Item" : "Itens"}`
                  : "os selecionados"}{" "}
                ao catálogo
              </Botao>
              <span className="texto-legenda text-grafite">
                {pendentes.length === 0
                  ? "Todos já foram adicionados."
                  : "Marque os Itens que quer adicionar. Entram como sugeridos, sem gastar Classificação do Plano."}
              </span>
            </div>
          </RegiaoComEstados>
        </Secao>
      ) : (
        <PainelMestreDetalhe
          aberto={aberto}
          aoFechar={fechar}
          tituloDetalhe="Painel do documento"
          rotuloFechar="Fechar painel do documento"
          lista={lista}
          detalhe={
            documentoAberto && (
              <PainelDoDocumento
                documento={documentoAberto}
                auditoriaId={auditoria.id}
                empresa={empresa}
                adicionados={adicionados}
                aoAdicionar={adicionar}
                navegacao={
                  navegavel
                    ? {
                        posicao: posicao + 1,
                        total: ids.length,
                        anterior: posicao > 0 ? () => irPara(-1) : undefined,
                        proximo: posicao < ids.length - 1 ? () => irPara(1) : undefined,
                      }
                    : undefined
                }
              />
            )
          }
        />
      )}
      {visao === "itens" && documentoAberto && (
        <p className="texto-legenda">Abra o documento pela lista de documentos.</p>
      )}
      {concluiu && (
        <ProvedorToasts>
          <ToastTarefa
            titulo={`Auditoria ${auditoria.numero} concluída`}
            versaoId={resumo.versoes.map((v) => v.versao.id).join(", ")}
            unidade="documentos"
            estado={{ tipo: "concluida", total: auditoria.totalDocumentos }}
            aberto={toastAberto}
            aoMudarAberto={setToastAberto}
          />
          <ViewportToasts />
        </ProvedorToasts>
      )}
    </div>
  );
};

const RegiaoDaLista = ({
  regiao,
  base,
}: {
  regiao: "carregando" | "vazio-filtro" | "erro";
  base: string;
}) => (
  <RegiaoComEstados
    estado={regiao}
    carregando={{ titulo: "Carregando o relatório", linhas: 5 }}
    vazio={{
      titulo: "Nada para mostrar",
      descricao: "Esta Auditoria não tem documentos conferidos ainda.",
      acao: { rotulo: "Voltar às Auditorias", href: base.replace(/\/[^/]+$/, "") },
    }}
    vazioDeFiltro={{
      titulo: "Nenhum documento neste filtro",
      descricao:
        "Os filtros se somam: o documento precisa atender a todos. Mude a situação, a gravidade ou o tipo, ou limpe todos.",
      acao: { rotulo: "Limpar filtros", href: base },
    }}
    erro={{
      titulo: "Não foi possível carregar o relatório",
      descricao: "O servidor não respondeu. Nada foi alterado.",
      acao: { rotulo: "Tentar de novo", href: base },
    }}
  >
    {null}
  </RegiaoComEstados>
);
