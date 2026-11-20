"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { refazerSimulacao } from "../../app/(painel)/simulacao/acoes";
import { diferencaDecimal, formatarData, formatarMoeda } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { EmpresaAtendida, Simulacao, VersaoTabelas } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { nomeDaVersao, versaoPorExtenso } from "../ui/selo-versao-tabelas";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import { AvisosDoContexto, somar, type UsoDoPlano } from "./simulacao-comum";

// ---- S5 Refazer e comparar ---------------------------------------------------------------------

const Variacao = ({ depois, antes }: { depois: string; antes: string }) => {
  const d = diferencaDecimal(depois, antes);
  return (
    <span className="texto-numero">
      {d.sentido === 0
        ? "igual"
        : `${d.sentido > 0 ? "aumenta" : "diminui"} ${formatarMoeda(d.texto)}`}
    </span>
  );
};

type Props = {
  original: Simulacao;
  // Com a API, refazer grava a Simulação refeita: sem `refeita` a tela pede para refazer; com ela, compara.
  refeita?: Simulacao;
  empresa: EmpresaAtendida;
  versaoVigente: VersaoTabelas;
  estado: string;
  integrado?: boolean;
  uso?: UsoDoPlano;
  sincronizacao?: Sincronizacao;
};

// ---- S5 com a API: pede para refazer ------------------------------------------------------------

const RefazerComAVersaoVigente = ({
  original,
  empresa,
  versaoVigente,
  estado,
  uso,
  sincronizacao,
}: Props) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/simulacoes`;
  const [refazendo, setRefazendo] = useState(false);
  const [erro, setErro] = useState<string>();
  const limite = uso?.situacao === "atingido";
  const refazer = async () => {
    setRefazendo(true);
    setErro(undefined);
    try {
      const r = await refazerSimulacao(empresa.id, original.id);
      if (r.ok) return router.push(`${base}/${original.id}/comparar?refeita=${r.id}`);
      setErro(r.erro);
    } catch {
      setErro("Não foi possível refazer a Simulação. A original não foi alterada.");
    }
    setRefazendo(false);
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="texto-titulo-pagina">Refazer a Simulação {original.numero}</h1>
        <p className="texto-corpo text-grafite">
          Original na <span className="texto-codigo">{versaoPorExtenso(original.versao)}</span>. A
          vigente é a <span className="texto-codigo">{versaoPorExtenso(versaoVigente)}</span>.
        </p>
      </div>
      <AvisosDoContexto
        estado={estado}
        uso={uso}
        sincronizacao={sincronizacao}
        versao={versaoVigente}
      />
      {original.versao.id === versaoVigente.id && (
        <Aviso tom="info" titulo="Esta Simulação já usa a Versão vigente">
          Refazer calcula de novo com a data de hoje e a mesma Versão.
        </Aviso>
      )}
      <BlocoRastreabilidade
        versao={versaoVigente}
        extras={[
          {
            rotulo: "Comparada com",
            valor: (
              <span className="texto-codigo">
                {nomeDaVersao(original.versao)}, {original.versao.data}
              </span>
            ),
          },
          {
            rotulo: "Data da operação",
            valor: <span className="texto-codigo">a de hoje, na Simulação refeita</span>,
          },
        ]}
      />
      <p className="texto-corpo">
        Refazer grava uma nova Simulação com a Versão vigente e a compara com a original, que não
        muda. A nova usa uma Simulação do limite do mês.
      </p>
      {erro && (
        <Aviso tom="erro" titulo="Não foi possível refazer a Simulação">
          {erro}
        </Aviso>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao variante="primario" disabled={limite} carregando={refazendo} onClick={refazer}>
          Refazer com a {versaoPorExtenso(versaoVigente)}
        </Botao>
        <Botao asChild variante="secundario">
          <Link href={`${base}/${original.id}`}>Voltar à original</Link>
        </Botao>
      </div>
    </div>
  );
};

export const CompararSimulacao = (p: Props) =>
  p.integrado && !p.refeita ? (
    <RefazerComAVersaoVigente {...p} />
  ) : (
    <ComparacaoDaSimulacao {...p} />
  );

const ComparacaoDaSimulacao = ({
  original,
  refeita: refeitaOuNada,
  empresa,
  versaoVigente,
  estado,
  integrado,
  sincronizacao,
}: Props) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/simulacoes`;
  const [salva, setSalva] = useState(false);
  const refeita = refeitaOuNada as Simulacao;
  type Linha = {
    n: number;
    descricao: string;
    a: Simulacao["itens"][number];
    b: Simulacao["itens"][number];
  };
  const linhas: Linha[] = original.itens.map((a, i) => ({
    n: i,
    descricao: a.descricao,
    a,
    b: refeita.itens[i] ?? a,
  }));
  const colunas: Coluna<Linha>[] = [
    { id: "item", titulo: "Item", celula: (l) => l.descricao },
    {
      id: "cbs-a",
      titulo: `CBS, ${nomeDaVersao(original.versao)}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.a.cbs),
    },
    {
      id: "cbs-b",
      titulo: `CBS, ${nomeDaVersao(refeita.versao)}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.b.cbs),
    },
    {
      id: "ibs-a",
      titulo: `IBS, ${nomeDaVersao(original.versao)}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.a.ibs),
    },
    {
      id: "ibs-b",
      titulo: `IBS, ${nomeDaVersao(refeita.versao)}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.b.ibs),
    },
    {
      id: "dif",
      titulo: "Efeito no devido",
      tipo: "numero",
      celula: (l) => (
        <Variacao
          depois={somar(l.b.cbs, l.b.ibs, l.b.is)}
          antes={somar(l.a.cbs, l.a.ibs, l.a.is)}
        />
      ),
    },
  ];
  return (
    <RegiaoComEstados
      estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
      carregando={{ titulo: `Refazendo com a ${versaoPorExtenso(versaoVigente)}`, linhas: 4 }}
      erro={{
        titulo: "Não foi possível refazer a Simulação",
        descricao: "O motor não respondeu. A Simulação original não foi alterada.",
        acao: { rotulo: "Tentar de novo", href: `${base}/${original.id}/comparar` },
      }}
      vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="texto-titulo-pagina">Refazer a Simulação {original.numero}</h1>
            <p className="texto-corpo text-grafite">
              Original na <span className="texto-codigo">{versaoPorExtenso(original.versao)}</span>,
              refeita na <span className="texto-codigo">{versaoPorExtenso(refeita.versao)}</span>, a
              vigente.
            </p>
          </div>
        </div>
        <AvisosDoContexto
          estado={estado}
          sincronizacao={sincronizacao}
          versao={versaoVigente}
          comLimite={false}
        />
        <BlocoRastreabilidade
          versao={refeita.versao}
          extras={[
            {
              rotulo: "Comparada com",
              valor: (
                <span className="texto-codigo">
                  {nomeDaVersao(original.versao)}, {original.versao.data}
                </span>
              ),
            },
            {
              rotulo: "Data da operação",
              valor: <span className="texto-codigo">{formatarData(original.dataOperacao)}</span>,
            },
            { rotulo: "Base legal", valor: "Por Item, na Simulação refeita" },
          ]}
        />
        <TabelaDensa
          rotulo="Comparação entre a Simulação original e a refeita"
          colunas={colunas}
          linhas={linhas}
          idDa={(l) => String(l.n)}
          rotuloDaLinha={(l) => l.descricao}
          alturaMaxima="max-h-none"
        />
        <div className="flex flex-wrap items-baseline justify-end gap-x-8 gap-y-2 border-t border-borda pt-3">
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">
              Devido na {versaoPorExtenso(original.versao)}
            </span>
            <span className="texto-numero">{formatarMoeda(original.totais.devido)}</span>
          </p>
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">
              Devido na {versaoPorExtenso(refeita.versao)}
            </span>
            <span className="texto-numero-grande">{formatarMoeda(refeita.totais.devido)}</span>
          </p>
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">Efeito</span>
            <Variacao depois={refeita.totais.devido} antes={original.totais.devido} />
          </p>
        </div>
        {(salva || integrado) && (
          <Aviso
            tom="sucesso"
            titulo={
              integrado
                ? `Simulação refeita salva como a Simulação ${refeita.numero}`
                : "Simulação refeita salva"
            }
            acao={
              integrado && (
                <Botao asChild variante="secundario">
                  <Link href={`${base}/${refeita.id}`}>Abrir a Simulação refeita</Link>
                </Botao>
              )
            }
          >
            A Simulação original continua guardada, com a {versaoPorExtenso(original.versao)}.
          </Aviso>
        )}
        <div className="flex flex-wrap gap-2">
          {!integrado && (
            <Botao variante="primario" onClick={() => setSalva(true)}>
              Salvar a Simulação refeita
            </Botao>
          )}
          <Botao variante="secundario" onClick={() => router.push(`${base}/${original.id}`)}>
            Voltar à original
          </Botao>
        </div>
      </div>
    </RegiaoComEstados>
  );
};
