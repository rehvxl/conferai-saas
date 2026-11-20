"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { colunasDaPlanilha, previaDaPlanilha } from "../../dominio/fixtures";
import type { EmpresaAtendida, ImportacaoDeItens } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, Select } from "../ui/campo";
import { CampoArquivo } from "../ui/campo-arquivo";
import { Definicoes } from "../ui/definicoes";
import { FaixaTarefa } from "../ui/faixa-tarefa";
import { FiltroEstados } from "../ui/filtro-estados";
import { RegiaoRolavel } from "../ui/regiao-rolavel";
import { type Coluna, TabelaDensa } from "../ui/tabela";

const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
const link = "text-nota underline underline-offset-2 rounded-sm";
const _unidades = ["UN", "CX", "KG", "RL", "HR"].map((u) => ({ valor: u, rotulo: u }));

// ---- I4 Importar planilha ----------------------------------------------------------------------

const destinos = [
  { valor: "ignorar", rotulo: "Ignorar esta coluna" },
  { valor: "descricao", rotulo: "Descrição (obrigatória)" },
  { valor: "codigo", rotulo: "NCM ou NBS" },
  { valor: "unidade", rotulo: "Unidade" },
];

export const ImportarPlanilha = ({
  empresa,
  estado,
}: {
  empresa: EmpresaAtendida;
  estado: string;
}) => {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<string | null>(null);
  const [erroDoArquivo, setErroDoArquivo] = useState<string | null>(
    estado === "erro"
      ? "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo."
      : null,
  );
  const [mapa, setMapa] = useState<Record<string, string>>({
    "Descrição do produto": "descricao",
    NCM: "codigo",
    Unidade: "unidade",
    "Código interno": "ignorar",
    "Preço de venda": "ignorar",
  });
  const [processando, setProcessando] = useState(estado === "carregando" ? 42 : 0);
  const [tentou, setTentou] = useState(false);
  const semDescricao = !Object.values(mapa).includes("descricao");

  const importar = () => {
    setTentou(true);
    if (semDescricao) return;
    setProcessando(1);
    let n = 1;
    const t = setInterval(() => {
      n += 24;
      setProcessando(Math.min(n, 120));
      if (n >= 120) {
        clearInterval(t);
        router.push(`/empresas/${empresa.id}/itens/importar/imp_4k7m2`);
      }
    }, 150);
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section aria-labelledby="passo-arquivo" className="flex flex-col gap-3">
        <h2 id="passo-arquivo" className="texto-titulo-secao">
          1. Arquivo
        </h2>
        <Campo
          rotulo="Planilha de Itens"
          ajuda="CSV ou XLSX, com uma linha por Item e a primeira linha com os nomes das colunas."
          erro={erroDoArquivo ?? undefined}
        >
          {(p) => (
            <CampoArquivo
              {...p}
              accept=".csv,.xlsx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setTentou(false);
                if (!f) return setArquivo(null);
                if (!/\.(csv|xlsx)$/i.test(f.name)) {
                  setArquivo(null);
                  return setErroDoArquivo(
                    "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo.",
                  );
                }
                setErroDoArquivo(null);
                setArquivo(f.name);
              }}
            />
          )}
        </Campo>
        {!arquivo && !erroDoArquivo && (
          <p className="texto-legenda text-grafite">
            Neste protótipo, qualquer arquivo CSV ou XLSX mostra a prévia ilustrativa de 120 linhas.
          </p>
        )}
      </section>

      {arquivo && (
        <section aria-labelledby="passo-mapa" className="flex flex-col gap-3">
          <h2 id="passo-mapa" className="texto-titulo-secao">
            2. Mapeamento de colunas
          </h2>
          <p className="texto-corpo max-w-prose text-grafite">
            Diga o que é cada coluna de <span className="texto-codigo">{arquivo}</span>. A descrição
            é obrigatória.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {colunasDaPlanilha.map((c) => (
              <Campo key={c} rotulo={c}>
                {(p) => (
                  <Select
                    {...p}
                    value={mapa[c]}
                    onValueChange={(v) => setMapa({ ...mapa, [c]: v })}
                    opcoes={destinos}
                  />
                )}
              </Campo>
            ))}
          </div>
          {tentou && semDescricao && (
            <Aviso tom="erro" titulo="Falta mapear a descrição">
              Escolha qual coluna é a descrição do Item para importar.
            </Aviso>
          )}
          <RegiaoRolavel rotulo="Prévia das primeiras linhas" className="overflow-x-auto">
            <table className="texto-tabela w-full border-collapse text-left">
              <caption className="texto-legenda pb-1 text-left text-grafite">
                Prévia das 5 primeiras linhas
              </caption>
              <thead>
                <tr className="border-b border-borda">
                  {colunasDaPlanilha.map((c) => (
                    <th key={c} scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                      {c}
                      {mapa[c] === "descricao" && (
                        <span className="ml-1 text-tinta">(descrição)</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previaDaPlanilha.map((l) => (
                  <tr key={l.join("|")} className="border-b border-divisor">
                    {l.map((v, j) => (
                      <td
                        key={`${v}-${colunasDaPlanilha[j]}`}
                        className={`px-3 py-1.5 ${j === 1 || j === 3 ? "texto-codigo" : ""}`}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </RegiaoRolavel>
        </section>
      )}

      {processando > 0 && (
        <FaixaTarefa
          titulo="Importando a planilha"
          feitos={processando}
          total={120}
          unidade="linhas"
          versaoId="T-0043"
        />
      )}

      {arquivo && processando === 0 && (
        <section aria-labelledby="passo-importar" className="flex flex-col gap-2">
          <h2 id="passo-importar" className="texto-titulo-secao">
            3. Importar
          </h2>
          <p className="texto-legenda text-grafite">
            Importar não gasta Classificações do Plano. Classificar os Itens depois, sim.
          </p>
          <div>
            <Botao variante="primario" onClick={importar}>
              Importar 120 linhas
            </Botao>
          </div>
        </section>
      )}
      <p className="texto-legenda text-grafite">
        <Link href={`/empresas/${empresa.id}/itens`} className={link}>
          Voltar para os Itens
        </Link>
      </p>
    </div>
  );
};

// ---- I5 Resultado da importação ----------------------------------------------------------------

export const ResultadoDaImportacao = ({
  importacao,
  empresa,
  params,
  estado,
}: {
  importacao: ImportacaoDeItens;
  empresa: EmpresaAtendida;
  params: Params;
  estado: string;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/itens/importar/${importacao.id}`;
  const situacao = params.situacao === "aceitas" ? "aceitas" : "rejeitadas";
  const [mensagem, setMensagem] = useState<string | null>(null);
  const limite = estado === "limite";
  const rejeitadas = estado === "vazio" ? [] : importacao.rejeitadas;
  const colunas: Coluna<(typeof rejeitadas)[number]>[] = [
    { id: "linha", titulo: "Linha", tipo: "numero", celula: (l) => l.linha },
    { id: "motivo", titulo: "Motivo", celula: (l) => l.motivo },
    {
      id: "conteudo",
      titulo: "Conteúdo original",
      celula: (l) => <span className="texto-codigo">{l.conteudo}</span>,
    },
  ];
  const regiao =
    estado === "carregando" || estado === "erro"
      ? estado
      : situacao === "aceitas"
        ? "aceitas"
        : rejeitadas.length
          ? "completo"
          : "vazio";
  return (
    <div className="flex flex-col gap-4">
      {limite && (
        <AvisoLimitePlano
          recurso="classificacao"
          usado={20}
          limite={20}
          plano="Gratuito"
          acao={verPlano}
        />
      )}
      <RegiaoComEstados
        estado={regiao === "completo" || regiao === "aceitas" ? "completo" : regiao}
        carregando={{ titulo: "Lendo o resultado da importação", linhas: 4 }}
        vazio={{
          titulo: "Nenhuma linha rejeitada",
          descricao: "Todas as linhas da planilha viraram Itens.",
          acao: { rotulo: "Ver os Itens", href: `/empresas/${empresa.id}/itens` },
        }}
        erro={{
          titulo: "Não foi possível carregar o resultado da importação",
          descricao: "O servidor não respondeu. Os Itens importados não foram afetados.",
          acao: { rotulo: "Tentar de novo", href: base },
        }}
      >
        <Definicoes
          itens={[
            {
              rotulo: "Arquivo",
              valor: <span className="texto-codigo">{importacao.arquivo}</span>,
            },
            {
              rotulo: "Linhas lidas",
              valor: <span className="texto-numero">{importacao.lidas}</span>,
            },
            {
              rotulo: "Linhas aceitas",
              valor: <span className="texto-numero">{importacao.aceitas}</span>,
            },
            {
              rotulo: "Linhas rejeitadas",
              valor: <span className="texto-numero">{rejeitadas.length}</span>,
            },
          ]}
        />
        <FiltroEstados
          rotulo="Linhas do resultado"
          opcoes={[
            {
              rotulo: "Rejeitadas",
              contagem: rejeitadas.length,
              href: base,
              ativo: situacao === "rejeitadas",
            },
            {
              rotulo: "Aceitas",
              contagem: importacao.aceitas,
              href: montarUrl(base, {}, { situacao: "aceitas" }),
              ativo: situacao === "aceitas",
            },
          ]}
        />
        {situacao === "aceitas" ? (
          <p className="texto-corpo max-w-prose text-grafite">
            As <span className="texto-numero">{importacao.aceitas}</span> linhas aceitas já são
            Itens, sem Classificação.{" "}
            <Link href={`/empresas/${empresa.id}/itens?estado=sem-classificacao`} className={link}>
              Ver os Itens sem Classificação
            </Link>
          </p>
        ) : (
          <TabelaDensa
            rotulo="Linhas rejeitadas"
            colunas={colunas}
            linhas={rejeitadas}
            idDa={(l) => String(l.linha)}
            rotuloDaLinha={(l) => `linha ${l.linha}`}
            alturaMaxima="max-h-none"
          />
        )}
        {mensagem && <Aviso tom="sucesso" titulo={mensagem} />}
        <div className="flex flex-wrap gap-2">
          <Botao
            variante="primario"
            disabled={limite}
            onClick={() => router.push(`/empresas/${empresa.id}/itens?estado=sem-classificacao`)}
          >
            Classificar os Itens sem Classificação
          </Botao>
          <Botao
            variante="secundario"
            onClick={() =>
              setMensagem(
                "Linhas rejeitadas exportadas em CSV, com número da linha e motivo, para você corrigir a planilha.",
              )
            }
          >
            Exportar linhas rejeitadas
          </Botao>
          <Botao asChild variante="fantasma">
            <Link href={`/empresas/${empresa.id}/itens/importar`}>Importar outra planilha</Link>
          </Botao>
        </div>
        {limite && (
          <p className="texto-legenda text-grafite">
            Classificar está bloqueado no limite do Plano. Os Itens importados continuam disponíveis
            para ler e editar.
          </p>
        )}
      </RegiaoComEstados>
    </div>
  );
};
