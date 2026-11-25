"use client";

import type { TarefaClassificarTodos } from "@conferai/contratos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type AtoDaClassificacao,
  agirNaClassificacao,
  editarItem,
  excluirItem,
} from "../../app/(painel)/empresas/[empresaId]/itens/acoes";
import {
  type ContagemPorEstado,
  type EmpresaAtendida,
  estadoDoItem,
  type Item,
  type VersaoDasTabelas,
} from "../../dominio/tipos";
import { confirmar, corrigir, manterConfirmada, reabrir, sugerir } from "../../dominio/transicoes";
import { montarUrl, type Params } from "../../prototipo/params";
import { type AcoesDoItem, PainelDoItem } from "../itens/painel-do-item";
import { processados, terminou, usarClassificarTodos } from "../itens/usar-classificar-todos";
import { JANELA_DE_DESFAZER_MS, useExclusaoAdiada } from "../itens/usar-exclusao-adiada";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { FaixaTarefa } from "../ui/faixa-tarefa";
import { FiltroEstados } from "../ui/filtro-estados";
import { IconeARevisar, IconeConfirmada, IconeSugerida } from "../ui/icones";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { PainelMestreDetalhe } from "../ui/mestre-detalhe";
import { Paginacao } from "../ui/paginacao";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";
import { ToastTarefa } from "../ui/toast-tarefa";
import { contribuicao, SeloDoItem, type Substituicao, somar } from "./itens-estado";

const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
const link = "text-nota underline underline-offset-2 rounded-sm";

// Resultado da tarefa "Classificar todos" (7.3): o resumo e, se parou, por quê e quantos seguem sem Classificação.
const ResultadoDoLote = ({
  tarefa,
  aoDispensar,
}: {
  tarefa: TarefaClassificarTodos;
  aoDispensar: () => void;
}) => {
  const { progresso: p, parada } = tarefa;
  const falhou = tarefa.status === "falhou";
  const titulo = falhou
    ? "A classificação dos Itens falhou"
    : parada
      ? `${parada.motivo === "limite_do_plano" ? "Paramos por falta de vaga no Plano" : "Paramos no limite de uso de IA desta Conta"}: ${parada.pendentes} Itens seguem sem Classificação`
      : "Classificação dos Itens concluída";
  return (
    <Aviso
      tom={falhou ? "erro" : parada ? "aviso" : "sucesso"}
      titulo={titulo}
      acao={
        <div className="flex flex-wrap gap-2">
          {parada?.motivo === "limite_do_plano" && verPlano}
          <Botao variante="fantasma" onClick={aoDispensar}>
            Dispensar
          </Botao>
        </div>
      }
    >
      <span className="texto-numero">{p.sugeridos}</span> sugeridos,{" "}
      <span className="texto-numero">{p.aRevisar}</span> a revisar,{" "}
      <span className="texto-numero">{p.semVaga}</span> sem vaga no Plano,{" "}
      <span className="texto-numero">{p.erros}</span> com erro. Versão das tabelas{" "}
      <span className="texto-codigo">{tarefa.versao.rotulo}</span>.
      {parada?.motivo === "orcamento_de_ia" &&
        " Os Itens que a tabela resolve sozinha seguem classificáveis; os que dependem de IA esperam o limite renovar."}
      {parada?.motivo === "limite_do_plano" &&
        " Ler, editar e exportar continuam. Mude de Plano ou espere o próximo mês para classificar o resto."}
      {falhou && " Os Itens já classificados continuam. Peça de novo para tentar os que faltam."}
    </Aviso>
  );
};

// ---- I1 Itens, lista com painel ----------------------------------------------------------------

export const TelaItens = ({
  empresa,
  pagina,
  params,
  estado,
  versaoVigente,
  itemAberto,
  tabelasDesatualizadas,
  integrado,
  usoDeClassificacoes,
}: {
  empresa: EmpresaAtendida;
  pagina: {
    linhas: Item[];
    total: number;
    pagina: number;
    paginas: number;
    contagens: ContagemPorEstado;
  };
  params: Params;
  estado: string;
  versaoVigente: VersaoDasTabelas;
  itemAberto: Item | null;
  tabelasDesatualizadas: boolean;
  // Com a API: Itens e Classificações reais (cada ato grava, com histórico e limite do Plano).
  integrado: boolean;
  // O uso do mês, para o aviso de limite (só com a API).
  usoDeClassificacoes?: { usadas: number; limite: number; plano: "Gratuito" | "Pro" };
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/itens`;
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const [subst, setSubst] = useState<Record<string, Substituicao>>({});
  const [selecionadas, setSelecionadas] = useState<ReadonlySet<string>>(new Set());
  const [tarefa, setTarefa] = useState<{ feitos: number; total: number } | null>(null);
  const [concluida, setConcluida] = useState<number | null>(null);
  const [ajuste, setAjuste] = useState(0);
  const [pedindo, setPedindo] = useState(false);
  const lote = usarClassificarTodos(empresa.id);
  const [menuAberto, setMenuAberto] = useState(false);
  const [excluido, setExcluido] = useState<{ id: string; descricao: string } | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erroDaAcao, setErroDaAcao] = useState<string | null>(null);
  const [tituloDoErro, setTituloDoErro] = useState("Não foi possível excluir");
  const raiz = useRef<HTMLDivElement>(null);
  const [focoNaLista, setFocoNaLista] = useState(0);
  const exclusao = useExclusaoAdiada({
    excluir: async (id) => {
      const r = await excluirItem(empresa.id, id);
      return r.ok ? undefined : r.erro;
    },
    // A API recusou: o Item volta à lista e a tela diz por quê.
    aoFalhar: (id, erro) => {
      setSubst((s) => {
        const { [id]: _, ...resto } = s;
        return resto;
      });
      setTituloDoErro("Não foi possível excluir");
      setErroDaAcao(erro);
    },
  });

  const limite = estado === "limite" ? "plano" : estado === "gasto-ia" ? "gasto-ia" : "livre";
  const atual = (id: string, item: Item) => {
    const s = subst[id];
    return s ? s.item : item;
  };
  const registrar = (original: Item, novo: Item | "excluido") =>
    setSubst((s) => ({
      ...s,
      [original.id]: {
        original: s[original.id]?.original ?? estadoDoItem(original),
        afetado: s[original.id]?.afetado ?? !!original.afetadoPorVersaoId,
        item: novo,
      },
    }));

  const linhas = pagina.linhas
    .map((i) => atual(i.id, i))
    .filter((i): i is Item => i !== "excluido");
  const aberto = itemAberto ? (atual(itemAberto.id, itemAberto) as Item | "excluido") : null;
  const itemDoPainel = aberto === "excluido" ? null : aberto;

  const contagens = useMemo(() => {
    let c = pagina.contagens;
    for (const s of Object.values(subst)) {
      c = somar(c, contribuicao(s.original), -1);
      c = somar(c, contribuicao(s.item === "excluido" ? "excluido" : estadoDoItem(s.item)), 1);
      if (s.afetado && (s.item === "excluido" || !s.item.afetadoPorVersaoId))
        c = { ...c, afetadosPorVersao: c.afetadosPorVersao - 1 };
    }
    return ajuste
      ? { ...c, semClassificacao: c.semClassificacao - ajuste, sugeridas: c.sugeridas + ajuste }
      : c;
  }, [pagina.contagens, subst, ajuste]);

  // "Classificar todos" é um job no worker (Q10, 7.3): aqui um relógio faz as vezes dele.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o relógio só depende da tarefa
  useEffect(() => {
    if (!tarefa) return;
    if (tarefa.feitos >= tarefa.total) {
      const visiveis = pagina.linhas.filter(
        (i) => estadoDoItem(atual(i.id, i) as Item) === "sem-classificacao",
      );
      for (const [n, i] of visiveis.entries())
        registrar(i, sugerir(i, n % 3 === 0 ? "regra" : "ia"));
      setAjuste((a) => a + Math.max(tarefa.total - visiveis.length, 0));
      setConcluida(tarefa.total);
      setTarefa(null);
      return;
    }
    const t = setTimeout(() => setTarefa({ ...tarefa, feitos: tarefa.feitos + 1 }), 250);
    return () => clearTimeout(t);
  }, [tarefa]);

  const iniciarTarefa = () => {
    if (limite !== "livre" || tarefa || lote.andamento || contagens.semClassificacao === 0) return;
    if (integrado) return void lote.iniciar();
    setConcluida(null);
    setTarefa({ feitos: 0, total: contagens.semClassificacao });
  };
  const emAndamento = estado === "tarefa" ? { feitos: 31, total: 85 } : tarefa;

  // Com a API o ato vai ao servidor, que revalida as telas; sem ela, a transição ilustrativa no navegador.
  const agir = async (id: string, ato: AtoDaClassificacao, cClassTrib?: string) => {
    setErroDaAcao(null);
    if (ato === "pedir") setPedindo(true);
    const r = await agirNaClassificacao(empresa.id, id, ato, cClassTrib);
    setPedindo(false);
    if (r.ok) return;
    setTituloDoErro("Não foi possível atualizar a Classificação");
    setErroDaAcao(r.erro);
  };

  const acoes = (i: Item): AcoesDoItem => ({
    confirmar: () => (integrado ? agir(i.id, "confirmar") : registrar(i, confirmar(i))),
    reabrir: () => (integrado ? agir(i.id, "reabrir") : registrar(i, reabrir(i))),
    manter: () => (integrado ? agir(i.id, "revisar") : registrar(i, manterConfirmada(i))),
    corrigir: (c) =>
      integrado ? agir(i.id, "corrigir", c.cClassTrib) : registrar(i, corrigir(i, c)),
    editar: async (d) => {
      if (integrado) {
        const r = await editarItem(empresa.id, i.id, {
          descricao: d.descricao,
          codigo: d.codigoInformado,
          unidade: d.unidade,
        });
        return r.ok ? undefined : r.erro;
      }
      registrar(i, {
        ...i,
        descricao: d.descricao,
        codigoInformado: d.codigoInformado || undefined,
        unidade: d.unidade,
      });
      return undefined;
    },
    excluir: () => {
      setErroDaAcao(null);
      setTituloDoErro("Não foi possível excluir");
      registrar(i, "excluido");
      exclusao.agendar(i.id);
      setExcluido({ id: i.id, descricao: i.descricao });
      router.replace(montarUrl(base, params, { item: undefined }));
      setFocoNaLista((n) => n + 1);
      setTimeout(() => setExcluido((e) => (e?.id === i.id ? null : e)), JANELA_DE_DESFAZER_MS);
    },
    pedir: () => {
      if (integrado) return agir(i.id, "pedir");
      setPedindo(true);
      setTimeout(() => {
        registrar(i, sugerir(i, i.id.endsWith("0") || i.id.endsWith("5") ? "regra" : "ia"));
        setPedindo(false);
      }, 1100);
    },
  });

  const fechar = () => router.replace(montarUrl(base, params, { item: undefined }));
  const abrir = (i: Item) => router.push(montarUrl(base, params, { item: i.id }));
  const hrefEstado = (e?: string) =>
    montarUrl(base, params, {
      estado: e,
      item: undefined,
      pagina: undefined,
      afetadosPor: undefined,
    });
  const estadoAtivo = typeof params.estado === "string" ? params.estado : "";
  const afetadosPor = typeof params.afetadosPor === "string" ? params.afetadosPor : "";
  const filtrado = !!(busca || estadoAtivo || afetadosPor);

  useAtalho("n", () => router.push(`${base}/novo`));
  useAtalho("i", () => router.push(`${base}/importar`));
  useAtalho("c", iniciarTarefa, { shift: true });
  useAtalho("e", () => setMenuAberto(true), { shift: true });

  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : linhas.length === 0
        ? filtrado
          ? "vazio-filtro"
          : "vazio"
        : "completo";

  const todasColunas: Coluna<Item>[] = [
    {
      id: "descricao",
      titulo: "Descrição",
      ordenavel: true,
      celula: (i) => (
        <span className="flex flex-wrap items-center gap-x-2">
          <Link href={montarUrl(base, params, { item: i.id })} scroll={false} className={link}>
            {i.descricao}
          </Link>
          {i.afetadoPorVersaoId && (
            <span className="texto-legenda rounded-sm border border-borda px-1 text-grafite">
              afetado por nova Versão
            </span>
          )}
        </span>
      ),
    },
    {
      id: "codigo",
      titulo: "NCM ou NBS",
      tipo: "codigo",
      ordenavel: true,
      celula: (i) => i.codigoInformado ?? "",
    },
    {
      id: "estado",
      titulo: "Estado e origem",
      ordenavel: true,
      celula: (i) => <SeloDoItem item={i} />,
    },
    { id: "cst", titulo: "CST", tipo: "codigo", celula: (i) => i.classificacao?.codigos.cst ?? "" },
    {
      id: "cclasstrib",
      titulo: "cClassTrib",
      tipo: "codigo",
      celula: (i) => i.classificacao?.codigos.cClassTrib ?? "",
    },
    {
      id: "versao",
      titulo: "Versão das tabelas",
      tipo: "codigo",
      celula: (i) => (i.classificacao ? nomeDaVersao(i.classificacao.versao) : ""),
    },
  ];
  // Com o painel aberto a lista fica com as colunas que decidem; as demais estão no painel.
  const colunas = aberto
    ? todasColunas.filter((c) => ["descricao", "estado", "cclasstrib"].includes(c.id))
    : todasColunas;
  const ordem = typeof params.ordem === "string" ? params.ordem : "descricao";
  const ordenacao = {
    coluna: ordem.replace("-", ""),
    sentido: ordem.startsWith("-") ? ("desc" as const) : ("asc" as const),
  };

  const lista = (
    <div className="flex flex-col gap-3">
      <FiltroEstados
        rotulo="Filtro por estado da Classificação"
        opcoes={[
          {
            rotulo: "Todos",
            contagem: contagens.todos,
            href: hrefEstado(),
            ativo: !estadoAtivo && !afetadosPor,
          },
          {
            rotulo: "Sem Classificação",
            contagem: contagens.semClassificacao,
            href: hrefEstado("sem-classificacao"),
            ativo: estadoAtivo === "sem-classificacao",
          },
          {
            rotulo: "Sugeridas",
            contagem: contagens.sugeridas,
            href: hrefEstado("sugerida"),
            ativo: estadoAtivo === "sugerida",
            icone: <IconeSugerida width={14} height={14} />,
          },
          {
            rotulo: "A revisar",
            contagem: contagens.aRevisar,
            href: hrefEstado("a-revisar"),
            ativo: estadoAtivo === "a-revisar",
            icone: <IconeARevisar width={14} height={14} />,
          },
          {
            rotulo: "Confirmadas",
            contagem: contagens.confirmadas,
            href: hrefEstado("confirmada"),
            ativo: estadoAtivo === "confirmada",
            icone: <IconeConfirmada width={14} height={14} />,
          },
        ]}
      />
      <p className="texto-legenda text-grafite">
        A revisar é parte das sugeridas: {contagens.sugeridas} sugeridas, das quais{" "}
        {contagens.aRevisar} a revisar.
        {afetadosPor && ` Filtrando os Itens afetados pela Versão ${afetadosPor}.`}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 basis-60">
          <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="Descrição ou NCM" />
        </div>
      </div>
      {selecionadas.size > 0 && (
        <div
          role="status"
          className="texto-corpo flex flex-wrap items-center gap-x-3 gap-y-2 bg-painel px-3 py-2"
        >
          <span>
            <span className="texto-numero">{selecionadas.size}</span> marcados
          </span>
          <Botao
            variante="secundario"
            onClick={() => {
              setErroDaAcao(null);
              const marcados = linhas.filter((x) => selecionadas.has(x.id));
              for (const i of marcados) {
                registrar(i, "excluido");
                exclusao.agendar(i.id);
              }
              setExcluido({ id: "varios", descricao: `${marcados.length} Itens` });
              setSelecionadas(new Set());
              setFocoNaLista((n) => n + 1);
              setTimeout(() => setExcluido(null), JANELA_DE_DESFAZER_MS);
            }}
          >
            Excluir marcados
          </Botao>
          <Botao variante="fantasma" onClick={() => setSelecionadas(new Set())}>
            Limpar marcação
          </Botao>
        </div>
      )}
      <TabelaDensa
        rotulo="Tabela de Itens"
        colunas={colunas}
        linhas={regiao === "completo" ? linhas : []}
        idDa={(i) => i.id}
        rotuloDaLinha={(i) => i.descricao}
        ordenacao={ordenacao}
        aoOrdenar={(c) => {
          const proxima = ordenacao.coluna === c && ordenacao.sentido === "asc" ? `-${c}` : c;
          router.replace(
            montarUrl(base, params, {
              ordem: proxima === "descricao" ? undefined : proxima,
              pagina: undefined,
            }),
          );
        }}
        selecionadas={selecionadas}
        aoSelecionar={setSelecionadas}
        aoAbrir={abrir}
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              carregando={{ titulo: "Carregando Itens", linhas: 6 }}
              vazio={{
                titulo: "Esta Empresa atendida ainda não tem Itens",
                descricao:
                  "Importe a planilha do catálogo ou cadastre um Item. Depois peça a Classificação.",
                acao: { rotulo: "Importar planilha", href: `${base}/importar` },
              }}
              vazioDeFiltro={{
                titulo: "Nenhum Item neste filtro",
                descricao: "Mude o estado ou a busca para ver outros Itens.",
                acao: { rotulo: "Limpar filtros", href: base },
              }}
              erro={{
                titulo: "Não foi possível carregar os Itens",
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
        <>
          <Paginacao
            pagina={pagina.pagina}
            paginas={pagina.paginas}
            hrefDe={(n) =>
              montarUrl(base, params, { pagina: n === 1 ? undefined : n, item: undefined })
            }
          />
          <p className="texto-legenda max-w-prose text-grafite">
            O estado vem sempre em texto, com a origem.{" "}
            <span className="max-sm:hidden">
              <Tecla>j</Tecla> <Tecla>k</Tecla> movem, <Tecla>Enter</Tecla> abre o Item no painel,{" "}
              <Tecla>x</Tecla> marca. Confirmar só vale no Item aberto.
            </span>
          </p>
        </>
      )}
    </div>
  );

  // Depois de excluir o foco volta à lista (a linha que o abriu já saiu): na primeira linha, ou em
  // "Novo Item" se a lista ficou vazia.
  useEffect(() => {
    if (!focoNaLista) return;
    const destino =
      raiz.current?.querySelector<HTMLElement>("tbody a") ??
      raiz.current?.querySelector<HTMLElement>('[aria-keyshortcuts="n"]');
    destino?.focus();
  }, [focoNaLista]);

  return (
    <div ref={raiz} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="texto-titulo-pagina">Itens</h1>
          <p className="texto-corpo text-grafite">
            <span className="texto-numero">{contagens.todos}</span> Itens,{" "}
            <span className="texto-numero">{contagens.sugeridas}</span> sugeridos,{" "}
            <span className="texto-numero">{contagens.aRevisar}</span> a revisar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Botao
            variante="primario"
            onClick={() => router.push(`${base}/novo`)}
            aria-keyshortcuts="n"
          >
            Novo Item <Tecla>n</Tecla>
          </Botao>
          <Botao
            variante="secundario"
            onClick={() => router.push(`${base}/importar`)}
            aria-keyshortcuts="i"
          >
            Importar planilha <Tecla>i</Tecla>
          </Botao>
          <Botao
            variante="secundario"
            onClick={iniciarTarefa}
            disabled={
              limite !== "livre" || !!tarefa || lote.andamento || contagens.semClassificacao === 0
            }
            aria-keyshortcuts="Shift+C"
          >
            Classificar todos os sem Classificação <Tecla>Shift C</Tecla>
          </Botao>
          <MenuSuspenso
            rotulo="Exportar"
            gatilho={
              <>
                Exportar <Tecla>Shift E</Tecla>
              </>
            }
            alinhar="end"
            atalhoDoGatilho="Shift+E"
            aberto={menuAberto}
            aoMudarAberto={setMenuAberto}
            itens={[
              {
                rotulo: "Planilha, com as colunas da tela",
                aoEscolher: () =>
                  setMensagem(
                    "Planilha gerada com as colunas da tela e o bloco de rastreabilidade.",
                  ),
              },
              {
                rotulo: "PDF, com o bloco de rastreabilidade em cada página",
                aoEscolher: () =>
                  setMensagem("PDF gerado com a base legal e a Versão das tabelas em cada página."),
              },
            ]}
          />
        </div>
      </div>

      {limite === "plano" && (
        <AvisoLimitePlano
          recurso="classificacao"
          usado={usoDeClassificacoes?.usadas ?? 20}
          limite={usoDeClassificacoes?.limite ?? 20}
          plano={usoDeClassificacoes?.plano ?? "Gratuito"}
          acao={verPlano}
        />
      )}
      {limite === "gasto-ia" && (
        <Aviso tom="aviso" titulo="O limite de uso de IA desta Conta foi atingido" acao={verPlano}>
          Itens que a tabela resolve sozinha ainda podem ser classificados. Itens que dependem de IA
          ficam sem Classificação até o limite renovar.
        </Aviso>
      )}
      {tabelasDesatualizadas && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId="T-0043" />
      )}
      {contagens.afetadosPorVersao > 0 && !afetadosPor && regiao === "completo" && (
        <Aviso
          tom="info"
          titulo={`A Versão ${versaoVigente.id} afeta ${contagens.afetadosPorVersao} Itens confirmados desta Empresa atendida`}
          acao={
            <Botao asChild variante="secundario">
              <Link href={montarUrl(base, {}, { afetadosPor: versaoVigente.id })} replace>
                Ver Itens afetados
              </Link>
            </Botao>
          }
        >
          As Classificações continuam confirmadas até você agir.
        </Aviso>
      )}
      {emAndamento && (
        <FaixaTarefa
          titulo="Classificando os Itens sem Classificação"
          feitos={emAndamento.feitos}
          total={emAndamento.total}
          versaoId={versaoVigente.id}
          aoCancelar={() => setTarefa(null)}
        />
      )}
      {lote.andamento && !lote.tarefa && (
        <p role="status" className="texto-legenda text-grafite">
          Iniciando a classificação dos Itens sem Classificação.
        </p>
      )}
      {lote.tarefa && !terminou(lote.tarefa) && (
        <FaixaTarefa
          titulo="Classificando os Itens sem Classificação"
          feitos={processados(lote.tarefa)}
          total={lote.tarefa.progresso.total}
          versaoId={lote.tarefa.versao.rotulo}
        />
      )}
      {lote.tarefa && terminou(lote.tarefa) && (
        <ResultadoDoLote tarefa={lote.tarefa} aoDispensar={lote.dispensar} />
      )}
      {lote.erro && (
        <Aviso tom="erro" titulo="Não foi possível classificar todos">
          {lote.erro}
        </Aviso>
      )}
      {erroDaAcao && (
        <Aviso tom="erro" titulo={tituloDoErro}>
          {erroDaAcao}
        </Aviso>
      )}
      {excluido && (
        <Aviso
          tom="sucesso"
          titulo={`Excluímos ${excluido.descricao}`}
          acao={
            <Botao
              variante="secundario"
              onClick={() => {
                exclusao.cancelarTodas();
                setSubst((s) => {
                  const resto = { ...s };
                  for (const k of Object.keys(resto))
                    if (resto[k]?.item === "excluido") delete resto[k];
                  return resto;
                });
                setExcluido(null);
              }}
            >
              Desfazer
            </Botao>
          }
        >
          Dá para desfazer por alguns segundos.
        </Aviso>
      )}
      {mensagem && (
        <Aviso
          tom="sucesso"
          titulo={mensagem}
          acao={
            <Botao variante="fantasma" onClick={() => setMensagem(null)}>
              Dispensar
            </Botao>
          }
        />
      )}

      <PainelMestreDetalhe
        aberto={!!itemDoPainel}
        aoFechar={fechar}
        tituloDetalhe="Painel do Item"
        lista={lista}
        detalhe={
          itemDoPainel && (
            <PainelDoItem
              item={itemDoPainel}
              versaoVigente={versaoVigente}
              limite={limite}
              tabelasDesatualizadas={tabelasDesatualizadas}
              pedindo={pedindo}
              erroDaIa={estado === "erro-ia"}
              acoes={acoes(itemDoPainel)}
            />
          )
        }
      />
      {lote.tarefa && terminou(lote.tarefa) && (
        <ToastTarefa
          titulo="Classificação dos Itens concluída"
          versaoId={lote.tarefa.versao.rotulo}
          estado={
            lote.tarefa.progresso.feitos === lote.tarefa.progresso.total
              ? { tipo: "concluida", total: lote.tarefa.progresso.total }
              : {
                  tipo: "falhas",
                  total: lote.tarefa.progresso.total,
                  falharam: lote.tarefa.progresso.total - lote.tarefa.progresso.feitos,
                }
          }
          aberto={lote.toastAberto}
          aoMudarAberto={(a) => !a && lote.fecharToast()}
        />
      )}
      {concluida !== null && (
        <ToastTarefa
          titulo="Classificação dos Itens concluída"
          versaoId={versaoVigente.id}
          estado={{ tipo: "concluida", total: concluida }}
          aberto
          aoMudarAberto={(a) => !a && setConcluida(null)}
        />
      )}
    </div>
  );
};
