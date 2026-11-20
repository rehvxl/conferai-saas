"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { EmpresaAtendida, ResumoDeSimulacao, VersaoTabelas } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Checkbox } from "../ui/campo";
import { IconeARevisar } from "../ui/icones";
import { MenuSuspenso } from "../ui/menu-suspenso";
import { Paginacao } from "../ui/paginacao";
import { nomeDaVersao, versaoPorExtenso } from "../ui/selo-versao-tabelas";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";
import { AvisosDoContexto, exportacaoIndisponivel, link, type UsoDoPlano } from "./simulacao-comum";

// ---- S1 Simulações da Empresa atendida ---------------------------------------------------------

export const ListaDeSimulacoes = ({
  empresa,
  pagina,
  params,
  estado,
  versaoVigente,
  totalSalvas,
  integrado = false,
  uso,
  sincronizacao,
}: {
  empresa: EmpresaAtendida;
  pagina: { linhas: ResumoDeSimulacao[]; total: number; pagina: number; paginas: number };
  params: Params;
  estado: string;
  versaoVigente: VersaoTabelas;
  totalSalvas: number;
  integrado?: boolean;
  uso?: UsoDoPlano;
  sincronizacao?: Sincronizacao;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/simulacoes`;
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const [menuAberto, setMenuAberto] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const soDesatualizadas = params.desatualizadas === "1";
  const limite = estado === "limite" || uso?.situacao === "atingido";
  const filtrado = !!(busca || soDesatualizadas);
  const desatualizadas = pagina.linhas.filter((s) => s.versao.id !== versaoVigente.id).length;
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : pagina.total === 0
        ? filtrado
          ? "vazio-filtro"
          : "vazio"
        : "completo";
  const nova = () => router.push(`${base}/nova`);
  useAtalho("n", nova, { habilitado: !limite });
  useAtalho("e", () => setMenuAberto(true), { shift: true });

  const colunas: Coluna<ResumoDeSimulacao>[] = [
    {
      id: "numero",
      titulo: "Simulação",
      celula: (s) => (
        <Link href={`${base}/${s.id}`} className={link}>
          Simulação <span className="texto-codigo">{s.numero}</span>
        </Link>
      ),
    },
    {
      id: "data",
      titulo: "Data da operação",
      tipo: "codigo",
      celula: (s) => formatarData(s.dataOperacao),
    },
    { id: "uf", titulo: "UF", celula: (s) => s.uf },
    { id: "itens", titulo: "Itens", tipo: "numero", celula: (s) => s.totalItens },
    {
      id: "devido",
      titulo: "Devido, CBS e IBS",
      tipo: "numero",
      celula: (s) => formatarMoeda(s.devido),
    },
    {
      id: "versao",
      titulo: "Versão das tabelas",
      celula: (s) => (
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="texto-codigo">{nomeDaVersao(s.versao)}</span>
          {s.versao.id !== versaoVigente.id && (
            <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
              <IconeARevisar width={14} height={14} />
              desatualizada
            </span>
          )}
        </span>
      ),
    },
    {
      id: "acao",
      titulo: "Ação",
      celula: (s) =>
        s.versao.id !== versaoVigente.id ? (
          <Link href={`${base}/${s.id}/comparar`} className={link}>
            Refazer e comparar
          </Link>
        ) : (
          ""
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="texto-titulo-pagina">Simulações</h1>
          <p className="texto-corpo text-grafite">
            <span className="texto-numero">{totalSalvas}</span> Simulações salvas em{" "}
            {empresa.nomeCurto}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Botao variante="primario" disabled={limite} onClick={nova} aria-keyshortcuts="n">
            Nova Simulação <Tecla>n</Tecla>
          </Botao>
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
              integrado
                ? exportacaoIndisponivel("a lista não tem arquivo, exporte cada Simulação")
                : [
                    {
                      rotulo: "Planilha, com as colunas da tela",
                      aoEscolher: () =>
                        setMensagem(
                          "Planilha gerada com as colunas da tela e a Versão das tabelas de cada Simulação.",
                        ),
                    },
                    {
                      rotulo: "PDF",
                      aoEscolher: () =>
                        setMensagem(
                          "PDF gerado com a base legal e a Versão das tabelas em cada página.",
                        ),
                    },
                  ]
            }
          />
        </div>
      </div>
      <AvisosDoContexto
        estado={estado}
        uso={uso}
        sincronizacao={sincronizacao}
        versao={versaoVigente}
      />
      {desatualizadas > 0 && regiao === "completo" && !soDesatualizadas && (
        <Aviso
          tom="aviso"
          titulo={`${desatualizadas} Simulações usaram uma Versão das tabelas anterior à vigente, ${versaoPorExtenso(versaoVigente)}`}
          acao={
            <Botao asChild variante="secundario">
              <Link href={montarUrl(base, {}, { desatualizadas: 1 })} replace>
                Ver só as desatualizadas
              </Link>
            </Botao>
          }
        >
          Refaça com a Versão atual e compare com a original para ver o efeito.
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
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 basis-60">
          <CampoBuscaTabela
            value={busca}
            onChange={setBusca}
            placeholder="Número ou descrição do Item"
          />
        </div>
        <Checkbox
          rotulo="Só as desatualizadas"
          checked={soDesatualizadas}
          onCheckedChange={(v) =>
            router.replace(
              montarUrl(base, params, {
                desatualizadas: v === true ? 1 : undefined,
                pagina: undefined,
              }),
            )
          }
        />
      </div>
      <TabelaDensa
        rotulo="Tabela de Simulações"
        colunas={colunas}
        linhas={regiao === "completo" ? pagina.linhas : []}
        idDa={(s) => s.id}
        rotuloDaLinha={(s) => `Simulação ${s.numero}`}
        aoAbrir={(s) => router.push(`${base}/${s.id}`)}
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              carregando={{ titulo: "Carregando Simulações", linhas: 5 }}
              vazio={{
                titulo: "Nenhuma Simulação salva nesta Empresa atendida",
                descricao:
                  "Simule a partir dos Itens do catálogo. A Simulação fica guardada aqui, com a Versão das tabelas que a gerou.",
                acao: { rotulo: "Nova Simulação", href: `${base}/nova` },
              }}
              vazioDeFiltro={{
                titulo: "Nenhuma Simulação neste filtro",
                descricao: "Mude a busca ou mostre todas.",
                acao: { rotulo: "Limpar filtros", href: base },
              }}
              erro={{
                titulo: "Não foi possível carregar as Simulações",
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
          pagina={pagina.pagina}
          paginas={pagina.paginas}
          hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : n })}
        />
      )}
    </div>
  );
};
