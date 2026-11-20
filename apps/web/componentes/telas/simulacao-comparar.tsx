"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { diferencaDecimal, formatarData, formatarMoeda } from "../../dominio/formatar";
import type { EmpresaAtendida, Simulacao, VersaoDasTabelas } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { type Coluna, TabelaDensa } from "../ui/tabela";

import { somar } from "./simulacao-comum";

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

export const CompararSimulacao = ({
  original,
  refeita,
  empresa,
  versaoVigente,
  estado,
}: {
  original: Simulacao;
  refeita: Simulacao;
  empresa: EmpresaAtendida;
  versaoVigente: VersaoDasTabelas;
  estado: string;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/simulacoes`;
  const [salva, setSalva] = useState(false);
  type Linha = { descricao: string; a: Simulacao["itens"][number]; b: Simulacao["itens"][number] };
  const linhas: Linha[] = original.itens.map((a, i) => ({
    descricao: a.descricao,
    a,
    b: refeita.itens[i] ?? a,
  }));
  const colunas: Coluna<Linha>[] = [
    { id: "item", titulo: "Item", celula: (l) => l.descricao },
    {
      id: "cbs-a",
      titulo: `CBS, ${original.versao.id}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.a.cbs),
    },
    {
      id: "cbs-b",
      titulo: `CBS, ${refeita.versao.id}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.b.cbs),
    },
    {
      id: "ibs-a",
      titulo: `IBS, ${original.versao.id}`,
      tipo: "numero",
      celula: (l) => formatarMoeda(l.a.ibs),
    },
    {
      id: "ibs-b",
      titulo: `IBS, ${refeita.versao.id}`,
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
      carregando={{ titulo: `Refazendo com a Versão ${versaoVigente.id}`, linhas: 4 }}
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
              Original na Versão <span className="texto-codigo">{original.versao.id}</span>, refeita
              na Versão <span className="texto-codigo">{refeita.versao.id}</span>, a vigente.
            </p>
          </div>
        </div>
        {estado === "desatualizadas" && (
          <AvisoTabelasDesatualizadas
            ultimaSincronizacao="12/11/2026"
            versaoId={versaoVigente.id}
          />
        )}
        <BlocoRastreabilidade
          versao={refeita.versao}
          extras={[
            {
              rotulo: "Comparada com",
              valor: (
                <span className="texto-codigo">
                  {original.versao.id}, {original.versao.data}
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
          idDa={(l) => l.descricao}
          rotuloDaLinha={(l) => l.descricao}
          alturaMaxima="max-h-none"
        />
        <div className="flex flex-wrap items-baseline justify-end gap-x-8 gap-y-2 border-t border-borda pt-3">
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">Devido na Versão {original.versao.id}</span>
            <span className="texto-numero">{formatarMoeda(original.totais.devido)}</span>
          </p>
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">Devido na Versão {refeita.versao.id}</span>
            <span className="texto-numero-grande">{formatarMoeda(refeita.totais.devido)}</span>
          </p>
          <p className="flex flex-col items-end">
            <span className="texto-rotulo text-grafite">Efeito</span>
            <Variacao depois={refeita.totais.devido} antes={original.totais.devido} />
          </p>
        </div>
        {salva && (
          <Aviso tom="sucesso" titulo="Simulação refeita salva">
            A Simulação original continua guardada, com a Versão {original.versao.id}.
          </Aviso>
        )}
        <div className="flex flex-wrap gap-2">
          <Botao variante="primario" onClick={() => setSalva(true)}>
            Salvar a Simulação refeita
          </Botao>
          <Botao variante="secundario" onClick={() => router.push(`${base}/${original.id}`)}>
            Voltar à original
          </Botao>
        </div>
      </div>
    </RegiaoComEstados>
  );
};
