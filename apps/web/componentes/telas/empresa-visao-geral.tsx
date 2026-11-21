"use client";

import Link from "next/link";
import { formatarData } from "../../dominio/formatar";
import type { EmpresaAtendida, ResumoDeSimulacao, VersaoTabelas } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Definicoes } from "../ui/definicoes";
import { FiltroEstados } from "../ui/filtro-estados";
import { IconeARevisar, IconeConfirmada, IconeSugerida } from "../ui/icones";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";

const link = "text-nota underline underline-offset-2 rounded-sm";
const _verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);

const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// ---- E3 Visão geral ----------------------------------------------------------------------------

export const VisaoGeral = ({
  empresa,
  versaoVigente,
  simulacoes,
  desatualizadas,
  estado,
}: {
  empresa: EmpresaAtendida;
  versaoVigente: VersaoTabelas;
  simulacoes: ResumoDeSimulacao[];
  desatualizadas: number;
  estado: string;
}) => {
  const p = empresa.pendencias;
  const base = `/empresas/${empresa.id}`;
  const semItens = empresa.totalItens === 0 || estado === "vazio";
  const atencao = [
    p.afetadosPorVersao > 0 && {
      n: p.afetadosPorVersao,
      texto: `Itens confirmados afetados pela Versão ${versaoVigente.id}`,
      href: `${base}/itens?afetadosPor=${versaoVigente.id}`,
      acao: "Revisar",
    },
    p.aRevisar > 0 && {
      n: p.aRevisar,
      texto: "Itens sugeridos a revisar",
      href: `${base}/itens?estado=a-revisar`,
      acao: "Revisar",
    },
    p.semClassificacao > 0 && {
      n: p.semClassificacao,
      texto: "Itens sem Classificação",
      href: `${base}/itens?estado=sem-classificacao`,
      acao: "Classificar",
    },
    desatualizadas > 0 && {
      n: desatualizadas,
      texto: "Simulações geradas por Versão anterior das tabelas",
      href: `${base}/simulacoes?desatualizadas=1`,
      acao: "Refazer",
    },
  ].filter(Boolean) as { n: number; texto: string; href: string; acao: string }[];

  const regiaoAtencao = semItens && estado !== "carregando" && estado !== "erro" ? "vazio" : estado;
  return (
    <div className="flex flex-col gap-8">
      <h1 className="sr-only">Visão geral de {empresa.nomeCurto}</h1>
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versaoVigente.id} />
      )}
      <Secao titulo="O que pede atenção agora">
        <RegiaoComEstados
          estado={regiaoAtencao}
          carregando={{ titulo: "Carregando pendências", linhas: 3 }}
          vazio={{
            titulo: "Esta Empresa atendida ainda não tem Itens",
            descricao:
              "Importe a planilha do catálogo ou cadastre um Item. Depois peça a Classificação.",
            acao: { rotulo: "Importar planilha", href: `${base}/itens/importar` },
          }}
          erro={{
            titulo: "Não foi possível carregar as pendências",
            descricao: "O servidor não respondeu. Os dados abaixo continuam.",
            acao: { rotulo: "Tentar de novo", href: base },
          }}
          faixaDeErro
        >
          {atencao.length === 0 ? (
            <p className="texto-corpo text-grafite">Nada pede atenção agora.</p>
          ) : (
            <ul>
              {atencao.map((a) => (
                <li
                  key={a.texto}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-divisor py-2"
                >
                  <p className="texto-corpo">
                    <span className="texto-numero">{a.n}</span> {a.texto}
                  </p>
                  <Link href={a.href} className={`${link} texto-rotulo`}>
                    {a.acao}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </RegiaoComEstados>
        {semItens && (
          <div>
            <Botao asChild variante="secundario">
              <Link href={`${base}/itens/novo`}>Novo Item</Link>
            </Botao>
          </div>
        )}
      </Secao>
      {!semItens && (
        <Secao titulo="Catálogo por estado">
          <FiltroEstados
            rotulo="Itens por estado da Classificação"
            opcoes={[
              { rotulo: "Todos", contagem: empresa.totalItens, href: `${base}/itens` },
              {
                rotulo: "Sem Classificação",
                contagem: p.semClassificacao,
                href: `${base}/itens?estado=sem-classificacao`,
              },
              {
                rotulo: "Sugeridas",
                contagem: p.sugeridas,
                href: `${base}/itens?estado=sugerida`,
                icone: <IconeSugerida width={14} height={14} />,
              },
              {
                rotulo: "A revisar",
                contagem: p.aRevisar,
                href: `${base}/itens?estado=a-revisar`,
                icone: <IconeARevisar width={14} height={14} />,
              },
              {
                rotulo: "Confirmadas",
                contagem: empresa.totalItens - p.semClassificacao - p.sugeridas,
                href: `${base}/itens?estado=confirmada`,
                icone: <IconeConfirmada width={14} height={14} />,
              },
            ]}
          />
          <p className="texto-legenda text-grafite">
            A revisar é parte das sugeridas: {p.sugeridas} sugeridas, das quais {p.aRevisar} a
            revisar.
          </p>
        </Secao>
      )}
      <Secao titulo="Últimas Simulações">
        <RegiaoComEstados
          estado={
            estado === "carregando" || estado === "erro"
              ? estado
              : simulacoes.length === 0
                ? "vazio"
                : "completo"
          }
          carregando={{ titulo: "Carregando Simulações", linhas: 3 }}
          vazio={{
            titulo: "Nenhuma Simulação salva",
            descricao: "Simule a partir dos Itens do catálogo para guardar o resultado aqui.",
            acao: { rotulo: "Nova Simulação", href: `${base}/simulacoes/nova` },
          }}
          erro={{
            titulo: "Não foi possível carregar as Simulações",
            descricao: "O servidor não respondeu.",
            acao: { rotulo: "Tentar de novo", href: base },
          }}
          faixaDeErro
        >
          <ul>
            {simulacoes.map((s) => (
              <li
                key={s.id}
                className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-b border-divisor py-2 sm:grid-cols-[12rem_8rem_minmax(0,1fr)]"
              >
                <Link href={`${base}/simulacoes/${s.id}`} className={link}>
                  Simulação <span className="texto-codigo">{s.numero}</span>
                </Link>
                <span className="texto-legenda text-grafite">
                  <span className="texto-codigo">{formatarData(s.dataOperacao)}</span>
                </span>
                <SeloVersaoTabelas
                  versao={s.versao}
                  desatualizada={s.versao.id !== versaoVigente.id}
                />
              </li>
            ))}
          </ul>
        </RegiaoComEstados>
      </Secao>
      <Secao titulo="Dados cadastrais">
        <Definicoes
          itens={[
            { rotulo: "Razão social", valor: empresa.razaoSocial },
            { rotulo: "CNPJ", valor: <span className="texto-codigo">{empresa.cnpj}</span> },
            { rotulo: "Regime", valor: empresa.regime },
            { rotulo: "CNAE", valor: <span className="texto-codigo">{empresa.cnae}</span> },
            { rotulo: "Município", valor: `${empresa.municipio}, ${empresa.uf}` },
          ]}
        />
        <Link href={`${base}/dados`} className={`${link} texto-rotulo`}>
          Editar dados
        </Link>
      </Secao>
    </div>
  );
};
