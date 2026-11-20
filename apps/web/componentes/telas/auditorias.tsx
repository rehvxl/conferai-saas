"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  rotuloDaSituacaoDaAuditoria,
  rotuloDoMes,
  type SituacaoDaAuditoria,
} from "../../dominio/auditoria";
import type { AuditoriaComResumo } from "../../dominio/fonte-auditoria";
import { formatarData, formatarInteiro } from "../../dominio/formatar";
import type { EmpresaAtendida, VersaoDasTabelas } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { ExplicacaoPro, link, Secao } from "../auditoria/comum";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { FiltroEstados } from "../ui/filtro-estados";
import { IconeCarregando } from "../ui/icones";
import { Paginacao } from "../ui/paginacao";
import { type Coluna, TabelaDensa } from "../ui/tabela";

type Dados = {
  linhas: AuditoriaComResumo[];
  total: number;
  pagina: number;
  paginas: number;
  totalDaEmpresa: number;
  evolucao: {
    periodo: string;
    documentos: number;
    semDivergencia: number;
    comDivergencia: number;
    naoConferidos: number;
  }[];
};

const situacoes: SituacaoDaAuditoria[] = ["em-processamento", "concluida", "concluida-com-erros"];

// ---- U1 Auditorias da Empresa atendida ---------------------------------------------------------

export const ListaDeAuditorias = ({
  empresa,
  dados,
  params,
  estado,
  versaoVigente,
}: {
  empresa: EmpresaAtendida;
  dados: Dados;
  params: Params;
  estado: string;
  versaoVigente: VersaoDasTabelas;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/auditorias`;
  const gratuito = estado === "gratuito";
  const periodo = typeof params.periodo === "string" ? params.periodo : "";
  const situacao = situacoes.find((s) => s === params.situacao);
  const filtrado = !!(periodo || situacao);
  const vazioReal = estado === "vazio" || (dados.totalDaEmpresa === 0 && !filtrado);
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro"
      ? estado
      : vazioReal
        ? "vazio"
        : dados.total === 0
          ? "vazio-filtro"
          : "completo";
  const nova = () => router.push(`${base}/nova`);
  useAtalho("n", nova, { habilitado: !gratuito });

  const hrefSituacao = (s?: string) => montarUrl(base, params, { situacao: s, pagina: undefined });
  const periodos = [
    { valor: "todos", rotulo: "Todos os períodos" },
    ...dados.evolucao.map((e) => ({ valor: e.periodo, rotulo: rotuloDoMes(e.periodo) })),
  ];

  const colunas: Coluna<AuditoriaComResumo>[] = [
    {
      id: "numero",
      titulo: "Auditoria",
      celula: (a) => (
        <Link href={`${base}/${a.id}`} className={`${link} whitespace-nowrap`}>
          Auditoria <span className="texto-codigo">{a.numero}</span>
        </Link>
      ),
    },
    {
      id: "periodo",
      titulo: "Documentos emitidos",
      tipo: "codigo",
      celula: (a) =>
        a.periodoDe === a.periodoAte
          ? formatarData(a.periodoDe)
          : `${formatarData(a.periodoDe)} a ${formatarData(a.periodoAte)}`,
    },
    {
      id: "documentos",
      titulo: "Documentos",
      tipo: "numero",
      celula: (a) => formatarInteiro(a.totalDocumentos),
    },
    {
      id: "divergentes",
      titulo: "Com divergência",
      tipo: "numero",
      celula: (a) => a.resumo.situacoes.divergente,
    },
    {
      id: "altas",
      titulo: "Divergências altas",
      tipo: "numero",
      celula: (a) => a.resumo.porGravidade.alta,
    },
    {
      id: "nao-conferidos",
      titulo: "Não conferidos",
      tipo: "numero",
      celula: (a) => a.resumo.situacoes["nao-conferido"],
    },
    {
      id: "versoes",
      titulo: "Versões das tabelas",
      celula: (a) => (
        <span className="texto-codigo whitespace-nowrap">
          {a.resumo.versoes.map((v) => v.versao.id).join(", ") || "Nenhuma"}
        </span>
      ),
    },
    {
      id: "situacao",
      titulo: "Situação",
      celula: (a) =>
        a.situacao === "em-processamento" ? (
          <span className="texto-rotulo inline-flex items-center gap-1 whitespace-nowrap">
            <IconeCarregando width={14} height={14} />
            Em processamento, <span className="texto-numero">{a.processados}</span> de{" "}
            <span className="texto-numero">{a.totalDocumentos}</span>
          </span>
        ) : (
          rotuloDaSituacaoDaAuditoria[a.situacao]
        ),
    },
    {
      id: "criada",
      titulo: "Criada em",
      tipo: "codigo",
      celula: (a) => formatarData(a.criadaEm),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="texto-titulo-pagina">Auditorias</h1>
          <p className="texto-corpo text-grafite">
            {gratuito ? (
              <>Auditoria de NF-e e NFS-e de {empresa.nomeCurto}</>
            ) : (
              <>
                <span className="texto-numero">{dados.totalDaEmpresa}</span> Auditorias em{" "}
                {empresa.nomeCurto}
              </>
            )}
          </p>
        </div>
        {!gratuito && (
          <Botao variante="primario" onClick={nova} aria-keyshortcuts="n">
            Nova Auditoria <Tecla>n</Tecla>
          </Botao>
        )}
      </div>

      {gratuito ? (
        <ExplicacaoPro empresa={empresa} />
      ) : (
        <>
          {estado === "desatualizadas" && (
            <AvisoTabelasDesatualizadas
              ultimaSincronizacao="12/11/2026"
              versaoId={versaoVigente.id}
            />
          )}
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div className="min-w-56">
              <Campo rotulo="Período">
                {(p) => (
                  <Select
                    {...p}
                    value={periodo || "todos"}
                    onValueChange={(v) =>
                      router.replace(
                        montarUrl(base, params, {
                          periodo: v === "todos" ? undefined : v,
                          pagina: undefined,
                        }),
                      )
                    }
                    opcoes={periodos}
                  />
                )}
              </Campo>
            </div>
            <FiltroEstados
              rotulo="Situação da Auditoria"
              opcoes={[
                { rotulo: "Todas", href: hrefSituacao(), ativo: !situacao },
                ...situacoes.map((s) => ({
                  rotulo: rotuloDaSituacaoDaAuditoria[s],
                  href: hrefSituacao(s),
                  ativo: situacao === s,
                })),
              ]}
            />
          </div>
          <TabelaDensa
            rotulo="Tabela de Auditorias"
            colunas={colunas}
            linhas={regiao === "completo" ? dados.linhas : []}
            idDa={(a) => a.id}
            rotuloDaLinha={(a) => `Auditoria ${a.numero}`}
            aoAbrir={(a) => router.push(`${base}/${a.id}`)}
            alturaMaxima="max-h-none"
            regiao={
              regiao === "completo" ? undefined : (
                <RegiaoComEstados
                  estado={regiao}
                  carregando={{ titulo: "Carregando Auditorias", linhas: 4 }}
                  vazio={{
                    titulo: "Nenhuma Auditoria nesta Empresa atendida",
                    descricao:
                      "Envie XMLs de NF-e e NFS-e. O relatório de divergências fica guardado aqui, com a Versão das tabelas que o gerou.",
                    acao: { rotulo: "Nova Auditoria", href: `${base}/nova` },
                  }}
                  vazioDeFiltro={{
                    titulo: "Nenhuma Auditoria neste filtro",
                    descricao: "Mude o período ou a situação, ou mostre todas.",
                    acao: { rotulo: "Limpar filtros", href: base },
                  }}
                  erro={{
                    titulo: "Não foi possível carregar as Auditorias",
                    descricao: "O servidor não respondeu. Nada foi alterado.",
                    acao: { rotulo: "Tentar de novo", href: base },
                  }}
                >
                  {null}
                </RegiaoComEstados>
              )
            }
          />
          {regiao === "completo" && (
            <Paginacao
              pagina={dados.pagina}
              paginas={dados.paginas}
              hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : n })}
            />
          )}

          {regiao === "completo" && dados.evolucao.length > 0 && (
            <Secao titulo="Evolução por período">
              <p className="texto-legenda max-w-prose text-grafite">
                Documentos por mês de emissão, das Auditorias concluídas; documentos não processados
                ficam de fora. Documentos não conferidos não entram na conta dos sem divergência.
                {dados.linhas.some((a) => a.situacao === "em-processamento") &&
                  " A Auditoria em processamento mostra só os documentos já conferidos."}
              </p>
              <TabelaDensa
                rotulo="Evolução por período"
                colunas={
                  [
                    {
                      id: "periodo",
                      titulo: "Período",
                      celula: (e) => (
                        <Link
                          href={montarUrl(base, params, { periodo: e.periodo, pagina: undefined })}
                          replace
                          className={`${link} whitespace-nowrap`}
                        >
                          {rotuloDoMes(e.periodo)}
                        </Link>
                      ),
                    },
                    {
                      id: "documentos",
                      titulo: "Documentos",
                      tipo: "numero",
                      celula: (e) => e.documentos,
                    },
                    {
                      id: "sem",
                      titulo: "Sem divergência",
                      tipo: "numero",
                      celula: (e) => e.semDivergencia,
                    },
                    {
                      id: "com",
                      titulo: "Com divergência",
                      tipo: "numero",
                      celula: (e) => e.comDivergencia,
                    },
                    {
                      id: "nc",
                      titulo: "Não conferidos",
                      tipo: "numero",
                      celula: (e) => e.naoConferidos,
                    },
                  ] satisfies Coluna<Dados["evolucao"][number]>[]
                }
                linhas={dados.evolucao}
                idDa={(e) => e.periodo}
                rotuloDaLinha={(e) => rotuloDoMes(e.periodo)}
                alturaMaxima="max-h-none"
              />
            </Secao>
          )}
        </>
      )}
    </div>
  );
};
