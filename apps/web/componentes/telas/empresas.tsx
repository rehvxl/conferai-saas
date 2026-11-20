"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buscarEmpresasPorCnpj } from "../../app/(painel)/empresas/acoes";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { pareceCnpj } from "../ui/cnpj";
import { Paginacao } from "../ui/paginacao";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";

const link = "text-nota underline underline-offset-2 rounded-sm";
const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);

const _Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// ---- E1 Empresas atendidas ---------------------------------------------------------------------

type Pendente = EmpresaAtendida["pendencias"];
const Pendencias = ({ p }: { p: Pendente }) => {
  const partes = [
    p.semClassificacao > 0 && (
      <span key="sem">
        <span className="texto-numero">{p.semClassificacao}</span> sem Classificação
      </span>
    ),
    p.sugeridas > 0 && (
      <span key="sug">
        <span className="texto-numero">{p.sugeridas}</span> sugeridas
        {p.aRevisar > 0 && (
          <>
            , das quais <span className="texto-numero">{p.aRevisar}</span> a revisar
          </>
        )}
      </span>
    ),
    p.afetadosPorVersao > 0 && (
      <span key="afet">
        <span className="texto-numero">{p.afetadosPorVersao}</span> afetados por nova Versão
      </span>
    ),
  ].filter(Boolean);
  if (!partes.length) return <span className="text-grafite">Nada pendente</span>;
  return (
    <span className="flex flex-wrap gap-x-2">
      {partes.map((x, i) => (
        <span key={(x as { key: string }).key}>
          {x}
          {i < partes.length - 1 && ","}
        </span>
      ))}
    </span>
  );
};

const semResultado = { linhas: [], total: 0, pagina: 1, paginas: 1 };

export const TelaEmpresas = ({
  pagina,
  params,
  estado,
  regimes,
  uso = { usadas: 1, limite: 1, plano: "Gratuito" },
}: {
  pagina: { linhas: EmpresaAtendida[]; total: number; pagina: number; paginas: number };
  params: Params;
  estado: string;
  regimes: string[];
  // Uso do Plano da Conta; nos protótipos vale 1 de 1.
  uso?: { usadas: number; limite: number; plano: string };
}) => {
  const router = useRouter();
  const [busca, setBusca] = useBuscaNaUrl("/empresas", params, "q", pareceCnpj);
  const situacao = params.situacao === "arquivadas" ? "arquivadas" : "ativas";
  const regime = typeof params.regime === "string" ? params.regime : "todos";
  const ordem = typeof params.ordem === "string" ? params.ordem : "razao";
  // Busca por CNPJ não vai à URL (Q4): o resultado vem de uma ação do servidor e fica no estado da tela.
  // `undefined`: buscando; `null`: a API falhou.
  const porCnpj = pareceCnpj(busca);
  const [achadas, setAchadas] = useState<typeof pagina | null>();
  useEffect(() => {
    setAchadas(undefined);
    if (!porCnpj) return;
    let vale = true;
    const espera = setTimeout(async () => {
      const r = await buscarEmpresasPorCnpj({
        q: busca,
        situacao,
        regime: regime === "todos" ? undefined : regime,
        ordem: ordem === "regime" || ordem === "pendencias" ? ordem : "razao",
      });
      if (vale) setAchadas(r);
    }, 300);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [porCnpj, busca, situacao, regime, ordem]);
  const lista = porCnpj ? (achadas ?? semResultado) : pagina;
  const estadoDaLista = porCnpj
    ? achadas === undefined
      ? "carregando"
      : achadas === null
        ? "erro"
        : estado
    : estado;
  const filtrado = !!(busca || regime !== "todos" || situacao === "arquivadas");
  const limite = estado === "limite";
  const atual: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estadoDaLista === "carregando" || estadoDaLista === "erro"
      ? estadoDaLista
      : estadoDaLista === "vazio"
        ? "vazio"
        : lista.total === 0
          ? filtrado
            ? "vazio-filtro"
            : "vazio"
          : "completo";

  const colunas: Coluna<EmpresaAtendida>[] = [
    {
      id: "razao",
      titulo: "Razão social",
      ordenavel: true,
      celula: (e) => (
        <span className="flex flex-wrap items-center gap-x-2">
          <Link href={`/empresas/${e.id}`} className={link}>
            {e.razaoSocial}
          </Link>
          {e.arquivada && (
            <span className="texto-legenda rounded-sm border border-dashed border-borda px-1 text-grafite">
              arquivada
            </span>
          )}
        </span>
      ),
    },
    { id: "cnpj", titulo: "CNPJ", tipo: "codigo", celula: (e) => e.cnpj },
    { id: "regime", titulo: "Regime", ordenavel: true, celula: (e) => e.regime },
    {
      id: "pendencias",
      titulo: "Pendências",
      ordenavel: true,
      celula: (e) => <Pendencias p={e.pendencias} />,
    },
  ];

  const irParaNova = () => router.push("/empresas/nova");
  const novaEmpresa = (
    <Botao
      variante="primario"
      disabled={limite}
      onClick={irParaNova}
      aria-describedby={limite ? "motivo-limite" : undefined}
    >
      Cadastrar Empresa atendida
    </Botao>
  );
  useAtalho("n", irParaNova, { habilitado: !limite });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="texto-titulo-pagina">Empresas atendidas</h1>
          <p className="texto-corpo max-w-prose text-grafite">
            Cada CNPJ guarda os Itens, as Classificações, as Simulações e, na onda 3, as Auditorias.
          </p>
        </div>
        {novaEmpresa}
      </div>
      {limite && (
        <div id="motivo-limite">
          <AvisoLimitePlano
            recurso="empresa"
            usado={uso.usadas}
            limite={uso.limite}
            plano={uso.plano}
            acao={verPlano}
          />
        </div>
      )}
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId="T-0043" />
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1 basis-64">
          <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="Razão social ou CNPJ" />
        </div>
        <Campo rotulo="Situação">
          {(p) => (
            <Select
              {...p}
              value={situacao}
              onValueChange={(v) =>
                router.replace(
                  montarUrl("/empresas", params, {
                    situacao: v === "ativas" ? undefined : v,
                    pagina: undefined,
                  }),
                )
              }
              opcoes={[
                { valor: "ativas", rotulo: "Ativas" },
                { valor: "arquivadas", rotulo: "Arquivadas" },
              ]}
            />
          )}
        </Campo>
        <Campo rotulo="Regime">
          {(p) => (
            <Select
              {...p}
              value={regime}
              onValueChange={(v) =>
                router.replace(
                  montarUrl("/empresas", params, {
                    regime: v === "todos" ? undefined : v,
                    pagina: undefined,
                  }),
                )
              }
              opcoes={[
                { valor: "todos", rotulo: "Todos os regimes" },
                ...regimes.map((r) => ({ valor: r, rotulo: r })),
              ]}
            />
          )}
        </Campo>
      </div>
      {situacao === "arquivadas" && (
        <p className="texto-legenda max-w-prose text-grafite">
          Empresas atendidas arquivadas são só leitura até você desarquivar e continuam contando no
          limite do Plano Gratuito.
        </p>
      )}
      <TabelaDensa
        rotulo="Tabela de Empresas atendidas"
        colunas={colunas}
        linhas={atual === "completo" ? lista.linhas : []}
        idDa={(e) => e.id}
        rotuloDaLinha={(e) => e.razaoSocial}
        ordenacao={{ coluna: ordem, sentido: "asc" }}
        aoOrdenar={(c) =>
          router.replace(
            montarUrl("/empresas", params, {
              ordem: c === "razao" ? undefined : c,
              pagina: undefined,
            }),
          )
        }
        aoAbrir={(e) => router.push(`/empresas/${e.id}`)}
        alturaMaxima="max-h-none"
        regiao={
          atual === "completo" ? undefined : (
            <RegiaoComEstados
              estado={atual}
              carregando={{ titulo: "Carregando Empresas atendidas", linhas: 5 }}
              vazio={{
                titulo: "Nenhuma Empresa atendida ainda",
                descricao:
                  "Cadastre o CNPJ de um cliente. Cada Empresa atendida guarda os Itens, as Classificações e as Simulações dele.",
                acao: { rotulo: "Cadastrar Empresa atendida", href: "/empresas/nova" },
              }}
              vazioDeFiltro={{
                titulo: "Nenhuma Empresa atendida com esses filtros",
                descricao: "Mude a busca ou o filtro para ver outras.",
                acao: { rotulo: "Limpar filtros", href: "/empresas" },
              }}
              erro={{
                titulo: "Não foi possível carregar as Empresas atendidas",
                descricao: "O servidor não respondeu. Nada foi alterado.",
                acao: { rotulo: "Tentar de novo", href: "/empresas" },
              }}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
      {atual === "completo" && !porCnpj && (
        <Paginacao
          pagina={pagina.pagina}
          paginas={pagina.paginas}
          hrefDe={(n) => montarUrl("/empresas", params, { pagina: n === 1 ? undefined : n })}
        />
      )}
    </div>
  );
};
