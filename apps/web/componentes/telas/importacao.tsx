"use client";

import type { PreviaDaPlanilha } from "@conferai/contratos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  importarPlanilha,
  lerPrevia,
} from "../../app/(painel)/empresas/[empresaId]/itens/importar/acoes";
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
import { Paginacao } from "../ui/paginacao";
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
const nomeDoDestino = { descricao: "descrição", codigo: "NCM ou NBS", unidade: "unidade" };
const tipos = [
  { valor: "mercadoria", rotulo: "Mercadoria" },
  { valor: "servico", rotulo: "Serviço" },
];
const arquivoRecusado =
  "Não foi possível enviar o arquivo. Confira se tem até 2 MB e se é CSV ou XLSX, e tente de novo.";

// Colunas que a API reconheceu pelo nome do cabeçalho, no formato do mapa da tela (índice da coluna).
const mapaDaSugestao = (s: PreviaDaPlanilha["sugestao"]) => {
  const mapa: Record<string, string> = {};
  if (s.colunaDescricao !== undefined) mapa[s.colunaDescricao] = "descricao";
  if (s.colunaCodigo !== undefined) mapa[s.colunaCodigo] = "codigo";
  if (s.colunaUnidade !== undefined) mapa[s.colunaUnidade] = "unidade";
  return mapa;
};

// `integrada`: com a API a planilha é enviada e lida de verdade (colunas, prévia e contagem vêm dela); sem
// ela, o protótipo mostra uma prévia ilustrativa.
export const ImportarPlanilha = ({
  empresa,
  estado,
  integrada = false,
}: {
  empresa: EmpresaAtendida;
  estado: string;
  integrada?: boolean;
}) => {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<File | null>(null);
  const [previa, setPrevia] = useState<PreviaDaPlanilha | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erroDoArquivo, setErroDoArquivo] = useState<string | null>(
    estado === "erro"
      ? "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo."
      : null,
  );
  const [mapa, setMapa] = useState<Record<string, string>>({
    "0": "descricao",
    "1": "codigo",
    "2": "unidade",
    "3": "ignorar",
    "4": "ignorar",
  });
  const [tipoPadrao, setTipoPadrao] = useState("mercadoria");
  const [erroDeEnvio, setErroDeEnvio] = useState<string | null>(null);
  const [processando, setProcessando] = useState(estado === "carregando" ? 42 : 0);
  const [tentou, setTentou] = useState(false);
  const colunas = integrada ? (previa?.colunas ?? []) : colunasDaPlanilha;
  const linhasDaPrevia = integrada ? (previa?.previa ?? []) : previaDaPlanilha;
  const totalDeLinhas = integrada ? (previa?.linhas ?? 0) : 120;
  const indices = colunas.map((_, i) => String(i));
  const destinoDe = (i: string) => mapa[i] ?? "ignorar";
  const colunasDe = (destino: string) => indices.filter((i) => destinoDe(i) === destino);
  const semDescricao = colunasDe("descricao").length === 0;
  const repetido = (["descricao", "codigo", "unidade"] as const).find(
    (d) => colunasDe(d).length > 1,
  );
  const ehCodigo = (j: number) =>
    integrada ? destinoDe(String(j)) === "codigo" : j === 1 || j === 3;

  const escolherArquivo = async (f: File | undefined) => {
    setTentou(false);
    setErroDeEnvio(null);
    setPrevia(null);
    setEnviado(null);
    if (!f) return setArquivo(null);
    if (!/\.(csv|xlsx)$/i.test(f.name)) {
      setArquivo(null);
      return setErroDoArquivo(
        "O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos e envie de novo.",
      );
    }
    setErroDoArquivo(null);
    if (!integrada) return setArquivo(f.name);
    setArquivo(null);
    setLendo(true);
    try {
      const dados = new FormData();
      dados.set("arquivo", f);
      const r = await lerPrevia(empresa.id, dados);
      if (!r.ok) return setErroDoArquivo(r.erro);
      setPrevia(r.previa);
      setMapa(mapaDaSugestao(r.previa.sugestao));
      setEnviado(f);
      setArquivo(f.name);
    } catch {
      setErroDoArquivo(arquivoRecusado);
    } finally {
      setLendo(false);
    }
  };

  const importar = async () => {
    setTentou(true);
    if (semDescricao || repetido) return;
    setProcessando(1);
    if (!integrada) {
      let n = 1;
      const t = setInterval(() => {
        n += 24;
        setProcessando(Math.min(n, 120));
        if (n >= 120) {
          clearInterval(t);
          router.push(`/empresas/${empresa.id}/itens/importar/imp_4k7m2`);
        }
      }, 150);
      return;
    }
    const dados = new FormData();
    dados.set("arquivo", enviado as File);
    const coluna = (destino: string) => colunasDe(destino)[0];
    dados.set("colunaDescricao", coluna("descricao") as string);
    for (const [campo, destino] of [
      ["colunaCodigo", "codigo"],
      ["colunaUnidade", "unidade"],
    ] as const) {
      const c = coluna(destino);
      if (c !== undefined) dados.set(campo, c);
    }
    dados.set("tipoPadrao", tipoPadrao);
    try {
      const r = await importarPlanilha(empresa.id, dados);
      if (r.ok) return router.push(`/empresas/${empresa.id}/itens/importar/${r.id}`);
      setErroDeEnvio(r.erro);
    } catch {
      setErroDeEnvio(arquivoRecusado);
    }
    setProcessando(0);
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section aria-labelledby="passo-arquivo" className="flex flex-col gap-3">
        <h2 id="passo-arquivo" className="texto-titulo-secao">
          1. Arquivo
        </h2>
        <Campo
          rotulo="Planilha de Itens"
          ajuda={`CSV ou XLSX, com uma linha por Item e a primeira linha com os nomes das colunas.${integrada ? " Até 2 MB e 5.000 linhas." : ""}`}
          erro={erroDoArquivo ?? undefined}
        >
          {(p) => (
            <CampoArquivo
              {...p}
              accept=".csv,.xlsx"
              disabled={lendo || processando > 0}
              onChange={(e) => escolherArquivo(e.target.files?.[0])}
            />
          )}
        </Campo>
        {lendo && (
          <p role="status" className="texto-legenda text-grafite">
            Lendo a planilha…
          </p>
        )}
        {!arquivo && !erroDoArquivo && !integrada && (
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
            {colunas.map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: o cabeçalho pode repetir nomes; a posição é a identidade da coluna
              <Campo key={i} rotulo={c}>
                {(p) => (
                  <Select
                    {...p}
                    value={destinoDe(String(i))}
                    onValueChange={(v) => setMapa({ ...mapa, [String(i)]: v })}
                    opcoes={destinos}
                  />
                )}
              </Campo>
            ))}
          </div>
          {integrada && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                rotulo="Tipo dos Itens sem NCM ou NBS válido"
                ajuda="Com 8 dígitos o Item é mercadoria (NCM); com 9, serviço (NBS). Sem código, vale esta escolha."
              >
                {(p) => (
                  <Select {...p} value={tipoPadrao} onValueChange={setTipoPadrao} opcoes={tipos} />
                )}
              </Campo>
            </div>
          )}
          {integrada && colunasDe("unidade").length === 0 && (
            <p className="texto-legenda text-grafite">
              Sem coluna de unidade, os Itens entram como UN.
            </p>
          )}
          {tentou && semDescricao && (
            <Aviso tom="erro" titulo="Falta mapear a descrição">
              Escolha qual coluna é a descrição do Item para importar.
            </Aviso>
          )}
          {tentou && repetido && (
            <Aviso tom="erro" titulo={`Mais de uma coluna como ${nomeDoDestino[repetido]}`}>
              Deixe só uma coluna para {nomeDoDestino[repetido]} e ignore as outras.
            </Aviso>
          )}
          <RegiaoRolavel rotulo="Prévia das primeiras linhas" className="overflow-x-auto">
            <table className="texto-tabela w-full border-collapse text-left">
              <caption className="texto-legenda pb-1 text-left text-grafite">
                Prévia das {linhasDaPrevia.length} primeiras linhas
              </caption>
              <thead>
                <tr className="border-b border-borda">
                  {colunas.map((c, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: o cabeçalho pode repetir nomes; a posição é a identidade da coluna
                    <th key={i} scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                      {c}
                      {destinoDe(String(i)) === "descricao" && (
                        <span className="ml-1 text-tinta">(descrição)</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhasDaPrevia.map((l, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: linhas da prévia podem se repetir; a ordem é fixa
                  <tr key={i} className="border-b border-divisor">
                    {indices.map((j) => (
                      <td
                        key={j}
                        className={`px-3 py-1.5 ${ehCodigo(Number(j)) ? "texto-codigo" : ""}`}
                      >
                        {l[Number(j)] ?? ""}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </RegiaoRolavel>
        </section>
      )}

      {processando > 0 &&
        (integrada ? (
          <p role="status" className="bg-painel p-3 texto-corpo">
            Importando {totalDeLinhas} linhas. Mantenha esta tela aberta até o fim.
          </p>
        ) : (
          <FaixaTarefa
            titulo="Importando a planilha"
            feitos={processando}
            total={120}
            unidade="linhas"
            versaoId="T-0043"
          />
        ))}

      {erroDeEnvio && (
        <Aviso tom="erro" titulo="Não foi possível importar">
          {erroDeEnvio}
        </Aviso>
      )}

      {arquivo && processando === 0 && (
        <section aria-labelledby="passo-importar" className="flex flex-col gap-2">
          <h2 id="passo-importar" className="texto-titulo-secao">
            3. Importar
          </h2>
          <p className="texto-legenda text-grafite">
            Importar não gasta Classificações do Plano. Classificar os Itens depois, sim.
            {integrada &&
              " Itens que já estão no catálogo, com a mesma descrição e o mesmo NCM ou NBS, ou que se repetem na planilha, são rejeitados e aparecem no resultado."}
          </p>
          <div>
            <Botao variante="primario" onClick={importar}>
              Importar {totalDeLinhas} linhas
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
  const totalRejeitadas =
    estado === "vazio" ? 0 : (importacao.totalRejeitadas ?? rejeitadas.length);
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
        : totalRejeitadas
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
              valor: <span className="texto-numero">{totalRejeitadas}</span>,
            },
          ]}
        />
        <FiltroEstados
          rotulo="Linhas do resultado"
          opcoes={[
            {
              rotulo: "Rejeitadas",
              contagem: totalRejeitadas,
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
            Itens. Os que a tabela resolve sozinha entram sugeridos pela regra; os demais ficam sem
            Classificação.{" "}
            <Link href={`/empresas/${empresa.id}/itens?estado=sem-classificacao`} className={link}>
              Ver os Itens sem Classificação
            </Link>
          </p>
        ) : (
          <>
            <TabelaDensa
              rotulo="Linhas rejeitadas"
              colunas={colunas}
              linhas={rejeitadas}
              idDa={(l) => String(l.linha)}
              rotuloDaLinha={(l) => `linha ${l.linha}`}
              alturaMaxima="max-h-none"
            />
            {importacao.paginacao && importacao.paginacao.paginas > 1 && (
              <Paginacao
                pagina={importacao.paginacao.pagina}
                paginas={importacao.paginacao.paginas}
                hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : String(n) })}
              />
            )}
          </>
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
          {importacao.exportarHref ? (
            // Download pela rota da web, que repassa o CSV da API; sem linha rejeitada não há o que baixar.
            totalRejeitadas > 0 && (
              <Botao asChild variante="secundario">
                <a href={importacao.exportarHref} download>
                  Exportar linhas rejeitadas
                </a>
              </Botao>
            )
          ) : (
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
          )}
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
