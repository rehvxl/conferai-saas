"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  ImpactoPorEmpresa,
  MudancaDeCodigo,
  NomeTabela,
  VersaoDasTabelas,
} from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { SeloMudanca } from "../ui/selo-mudanca";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import { AvisoDoGratuito, Desatualizadas, link, nomes, Secao } from "./tabelas-comum";

// ---- T5 Comparar duas Versões ------------------------------------------------------------------

export const CompararVersoes = ({
  mudancas,
  de,
  para,
  versoes,
  estado,
}: {
  mudancas: MudancaDeCodigo[];
  de: VersaoDasTabelas;
  para: VersaoDasTabelas;
  versoes: VersaoDasTabelas[];
  estado: string;
}) => {
  const router = useRouter();
  const gratuito = estado === "limite";
  const opcoes = versoes.map((v) => ({
    valor: v.id,
    rotulo: `${v.id}, ${v.data}${v.vigente ? ", vigente" : ""}`,
  }));
  const grupos = (Object.keys(nomes) as NomeTabela[])
    .map((t) => ({ t, linhas: mudancas.filter((m) => m.tabela === t) }))
    .filter((g) => g.linhas.length);
  const colunas: Coluna<MudancaDeCodigo>[] = [
    { id: "tipo", titulo: "Mudança", celula: (m) => <SeloMudanca mudanca={m.tipo} /> },
    {
      id: "codigo",
      titulo: "Código",
      tipo: "codigo",
      celula: (m) => (
        <Link
          href={`/tabelas/${m.tabela}/${encodeURIComponent(m.codigo)}?versao=${para.id}`}
          className={link}
        >
          {m.codigo}
        </Link>
      ),
    },
    {
      id: "antes",
      titulo: `Antes, ${de.id}`,
      celula: (m) => m.antes ?? <span className="text-grafite">não existia</span>,
    },
    {
      id: "depois",
      titulo: `Depois, ${para.id}`,
      celula: (m) => m.depois ?? <span className="text-grafite">removido</span>,
    },
  ];
  const regiao =
    estado === "carregando" || estado === "erro"
      ? estado
      : mudancas.length === 0 || estado === "vazio"
        ? "vazio"
        : "completo";
  return (
    <div className="flex flex-col gap-4">
      {estado === "desatualizadas" && <Desatualizadas versao={para} />}
      {gratuito && <AvisoDoGratuito />}
      <div className="flex flex-wrap items-end gap-3">
        <Campo rotulo="De">
          {(p) => (
            <Select
              {...p}
              value={de.id}
              disabled={gratuito}
              onValueChange={(v) =>
                router.replace(`/tabelas/versoes/comparar?de=${v}&para=${para.id}`)
              }
              opcoes={opcoes}
            />
          )}
        </Campo>
        <Campo rotulo="Para">
          {(p) => (
            <Select
              {...p}
              value={para.id}
              disabled={gratuito}
              onValueChange={(v) =>
                router.replace(`/tabelas/versoes/comparar?de=${de.id}&para=${v}`)
              }
              opcoes={opcoes}
            />
          )}
        </Campo>
      </div>
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Calculando as diferenças", linhas: 5 }}
        vazio={{
          titulo: "Sem diferenças entre as duas Versões",
          descricao: `Nenhum código foi acrescentado, removido ou alterado entre ${de.id} e ${para.id}.`,
          acao: { rotulo: "Ver as Versões", href: "/tabelas/versoes" },
        }}
        erro={{
          titulo: "Não foi possível comparar as Versões",
          descricao: "O servidor não respondeu. Nada foi alterado.",
          acao: {
            rotulo: "Tentar de novo",
            href: `/tabelas/versoes/comparar?de=${de.id}&para=${para.id}`,
          },
        }}
      >
        <div className="flex flex-col gap-8">
          <p className="texto-corpo">
            <span className="texto-numero">{mudancas.length}</span> mudanças entre{" "}
            <span className="texto-codigo">{de.id}</span> e{" "}
            <span className="texto-codigo">{para.id}</span>.{" "}
            <Link href={`/tabelas/versoes/${para.id}/impacto`} className={link}>
              Ver o impacto nos seus Itens
            </Link>
          </p>
          {grupos.map((g) => (
            <Secao key={g.t} titulo={nomes[g.t]}>
              <TabelaDensa
                rotulo={`Mudanças em ${nomes[g.t]}`}
                colunas={colunas}
                linhas={g.linhas}
                idDa={(m) => `${m.tabela}-${m.codigo}`}
                rotuloDaLinha={(m) => m.codigo}
                alturaMaxima="max-h-none"
              />
            </Secao>
          ))}
        </div>
      </RegiaoComEstados>
    </div>
  );
};

// ---- T6 Impacto de uma Versão ------------------------------------------------------------------

export const ImpactoDaVersao = ({
  versao,
  impacto,
  estado,
  empresaFiltrada,
}: {
  versao: VersaoDasTabelas;
  impacto: ImpactoPorEmpresa[];
  estado: string;
  empresaFiltrada?: string;
}) => {
  const lista = empresaFiltrada ? impacto.filter((e) => e.empresaId === empresaFiltrada) : impacto;
  const total = impacto.reduce((s, e) => s + e.afetados.length, 0);
  const regiao =
    estado === "carregando" || estado === "erro"
      ? estado
      : lista.length === 0 || estado === "vazio"
        ? "vazio"
        : "completo";
  return (
    <div className="flex flex-col gap-4">
      {estado === "desatualizadas" && <Desatualizadas versao={versao} />}
      <BlocoRastreabilidade
        versao={versao}
        extras={[
          {
            rotulo: "O que mudou",
            valor: (
              <>
                <span className="texto-numero">{versao.resumo.acrescentados}</span> acrescentados,{" "}
                <span className="texto-numero">{versao.resumo.removidos}</span> removidos,{" "}
                <span className="texto-numero">{versao.resumo.alterados}</span> alterados
              </>
            ),
          },
        ]}
      />
      <p className="texto-corpo">
        <Link href={`/tabelas/versoes/comparar?de=T-0042&para=${versao.id}`} className={link}>
          Ver o que mudou, código a código
        </Link>
      </p>
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Procurando os Itens afetados", linhas: 4 }}
        vazio={{
          titulo: "Nenhum Item confirmado foi afetado por esta Versão",
          descricao:
            "As mudanças desta Versão não tocam as Classificações confirmadas das suas Empresas atendidas.",
          acao: { rotulo: "Ver as Versões", href: "/tabelas/versoes" },
        }}
        erro={{
          titulo: "Não foi possível calcular o impacto",
          descricao: "O servidor não respondeu. Nada foi alterado.",
          acao: { rotulo: "Tentar de novo", href: `/tabelas/versoes/${versao.id}/impacto` },
        }}
      >
        <p className="texto-corpo">
          <span className="texto-numero">{total}</span> Itens confirmados afetados em{" "}
          <span className="texto-numero">{impacto.length}</span> Empresas atendidas. A Classificação
          continua confirmada até você agir.
        </p>
        <div className="flex flex-col gap-8">
          {lista.map((e) => (
            <Secao key={e.empresaId} titulo={e.razaoSocial}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="texto-legenda text-grafite">
                  CNPJ <span className="texto-codigo">{e.cnpj}</span>,{" "}
                  <span className="texto-numero">{e.afetados.length}</span> Itens afetados
                </p>
                <Botao asChild variante="primario">
                  <Link href={`/empresas/${e.empresaId}/itens?afetadosPor=${versao.id}`}>
                    Revisar na Empresa atendida
                  </Link>
                </Botao>
              </div>
              <TabelaDensa
                rotulo={`Itens afetados em ${e.razaoSocial}`}
                colunas={[
                  {
                    id: "item",
                    titulo: "Item",
                    celula: (i) => (
                      <Link
                        href={`/empresas/${e.empresaId}/itens?item=${i.itemId}`}
                        className={link}
                      >
                        {i.descricao}
                      </Link>
                    ),
                  },
                  {
                    id: "cclasstrib",
                    titulo: "cClassTrib",
                    tipo: "codigo",
                    celula: (i) => i.cClassTrib,
                  },
                  { id: "resumo", titulo: "O que mudou", celula: (i) => i.resumo },
                ]}
                linhas={e.afetados}
                idDa={(i) => i.itemId}
                rotuloDaLinha={(i) => i.descricao}
                alturaMaxima="max-h-none"
              />
            </Secao>
          ))}
        </div>
      </RegiaoComEstados>
    </div>
  );
};
