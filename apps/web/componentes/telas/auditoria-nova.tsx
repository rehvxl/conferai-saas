"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { formatarInteiro } from "../../dominio/formatar";
import type { EmpresaAtendida, VersaoDasTabelas } from "../../dominio/tipos";
import { ExplicacaoPro, link, Secao } from "../auditoria/comum";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo } from "../ui/campo";
import { CampoArquivo } from "../ui/campo-arquivo";
import { Definicoes } from "../ui/definicoes";
import { FaixaTarefa } from "../ui/faixa-tarefa";
import { IconeDivergente, IconeVerificar } from "../ui/icones";
import { type Coluna, TabelaDensa } from "../ui/tabela";

// Limites ilustrativos do envio, ditos na tela porque são o que o contador precisa saber antes de
// enviar; os valores finais são decisão de engenharia (docs/design/prototipos-onda3.md).
const LIMITE_XML = 2 * 1024 * 1024;
const LIMITE_ZIP = 50 * 1024 * 1024;
const LIMITE_DOCUMENTOS = 500;

type Arquivo = {
  id: string;
  nome: string;
  tipo: "xml" | "zip" | "reuso";
  bytes: number;
  // Documentos que o arquivo traz; desconhecido num ZIP real, que só é aberto ao iniciar.
  documentos: number | null;
  erro?: string;
};

const tamanho = (b: number) =>
  b >= 1024 * 1024
    ? `${(b / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(b / 1024))} KB`;

const xmlDeExemplo = (n: number): Arquivo => ({
  id: `nfe-${n}`,
  nome: `nfe-${String(n).padStart(6, "0")}.xml`,
  tipo: "xml",
  bytes: (150 + ((n * 37) % 120)) * 1024,
  documentos: 1,
});
const zipDeExemplo: Arquivo = {
  id: "zip-novembro",
  nome: "xmls-novembro.zip",
  tipo: "zip",
  bytes: 14.2 * 1024 * 1024,
  documentos: 60,
};
const exemplos = {
  um: [xmlDeExemplo(412)],
  vinte4: Array.from({ length: 24 }, (_, k) => xmlDeExemplo(301 + k)),
  zip: [zipDeExemplo],
  erros: [
    xmlDeExemplo(412),
    {
      id: "zip-grande",
      nome: "notas-do-ano.zip",
      tipo: "zip",
      bytes: 80 * 1024 * 1024,
      documentos: null,
      erro: `O ZIP passa de ${tamanho(LIMITE_ZIP)}. Divida em arquivos menores e envie de novo.`,
    },
    {
      id: "zip-vazio",
      nome: "vazio.zip",
      tipo: "zip",
      bytes: 22,
      documentos: 0,
      erro: "O ZIP não tem nenhum XML. Confira o arquivo e envie de novo.",
    },
  ] satisfies Arquivo[],
};

const avaliar = (f: File): Arquivo | { rejeitado: string } => {
  const nome = f.name;
  const ext = /\.(xml|zip)$/i.exec(nome)?.[1]?.toLowerCase() as "xml" | "zip" | undefined;
  if (!ext) return { rejeitado: nome };
  const base = {
    id: `${nome}-${f.size}`,
    nome,
    tipo: ext,
    bytes: f.size,
    documentos: ext === "xml" ? 1 : null,
  } as const;
  if (f.size === 0)
    return { ...base, documentos: 0, erro: "O arquivo está vazio. Confira e envie de novo." };
  if (ext === "xml" && f.size > LIMITE_XML)
    return { ...base, erro: `O XML passa de ${tamanho(LIMITE_XML)}.` };
  if (ext === "zip" && f.size > LIMITE_ZIP)
    return { ...base, erro: `O ZIP passa de ${tamanho(LIMITE_ZIP)}. Divida e envie de novo.` };
  return base;
};

// O protótipo não lê o conteúdo: o destino depende do que foi enviado, para cada caso cair na
// Auditoria de exemplo certa (um documento, vários XMLs, ZIP em massa).
const destinoDe = (validos: Arquivo[]) =>
  validos.some((a) => a.tipo !== "xml")
    ? "aud_7m3p1"
    : validos.length > 1
      ? "aud_5k8n2"
      : "aud_1a3b7";

// ---- U2 Nova Auditoria -------------------------------------------------------------------------

export const NovaAuditoria = ({
  empresa,
  estado,
  versaoVigente,
  refazer,
}: {
  empresa: EmpresaAtendida;
  estado: string;
  versaoVigente: VersaoDasTabelas;
  // Número e total de documentos da Auditoria que está sendo refeita (13.5).
  refazer?: { numero: string; documentos: number };
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/auditorias`;
  const gratuito = estado === "gratuito";
  const [arquivos, setArquivos] = useState<Arquivo[]>(() =>
    refazer
      ? [
          {
            id: "reuso",
            nome: `Documentos da Auditoria ${refazer.numero}`,
            tipo: "reuso",
            bytes: 0,
            documentos: refazer.documentos,
          },
        ]
      : estado === "erro"
        ? exemplos.erros
        : estado === "carregando"
          ? exemplos.vinte4
          : [],
  );
  const [ignorados, setIgnorados] = useState<string[]>([]);
  const [envio, setEnvio] = useState(estado === "carregando" ? 11 : 0);
  const iniciado = useRef(false);

  const validos = arquivos.filter((a) => !a.erro);
  const comErro = arquivos.filter((a) => a.erro);
  const xmls = validos.filter((a) => a.tipo === "xml").length;
  const zips = validos.filter((a) => a.tipo === "zip").length;
  const reuso = validos.find((a) => a.tipo === "reuso");
  const documentos = validos.reduce((s, a) => s + (a.documentos ?? 0), 0);
  const contagemExata = validos.every((a) => a.documentos !== null);
  const enviando = envio > 0;

  const adicionar = (novos: Arquivo[]) =>
    setArquivos((atual) => [
      ...atual.filter((a) => a.tipo !== "reuso"),
      ...novos.filter((n) => !atual.some((a) => a.id === n.id)),
    ]);
  const trocar = (novos: Arquivo[]) => {
    setIgnorados([]);
    setArquivos(novos);
  };

  const iniciar = () => {
    if (!validos.length || iniciado.current) return;
    iniciado.current = true;
    const total = validos.length;
    let n = 0;
    setEnvio(1);
    const t = setInterval(() => {
      n += Math.max(1, Math.ceil(total / 6));
      setEnvio(Math.min(n, total));
      if (n >= total) {
        clearInterval(t);
        router.push(`${base}/${destinoDe(validos)}`);
      }
    }, 250);
  };
  const colunas: Coluna<Arquivo>[] = [
    {
      id: "nome",
      titulo: "Arquivo",
      celula: (a) => <span className="texto-codigo">{a.nome}</span>,
    },
    {
      id: "tipo",
      titulo: "Tipo",
      celula: (a) => (a.tipo === "xml" ? "XML" : a.tipo === "zip" ? "ZIP" : "Já enviados"),
    },
    {
      id: "tamanho",
      titulo: "Tamanho",
      tipo: "numero",
      celula: (a) => (a.tipo === "reuso" ? "Sem novo envio" : tamanho(a.bytes)),
    },
    {
      id: "documentos",
      titulo: "Documentos",
      tipo: "numero",
      celula: (a) => (a.documentos === null ? "Lidos ao iniciar" : a.documentos),
    },
    {
      id: "conferencia",
      titulo: "Resultado do arquivo",
      celula: (a) =>
        a.erro ? (
          <span className="texto-legenda inline-flex items-start gap-1 text-erro-texto">
            <IconeDivergente width={14} height={14} className="mt-0.5 shrink-0" />
            {a.erro}
          </span>
        ) : (
          <span className="texto-rotulo inline-flex items-center gap-1 text-sucesso-texto">
            <IconeVerificar width={14} height={14} />
            Pode seguir
          </span>
        ),
    },
    {
      id: "acao",
      titulo: "Ação",
      celula: (a) => (
        <Botao
          variante="fantasma"
          disabled={enviando}
          aria-label={`Remover ${a.nome}`}
          onClick={() => setArquivos((x) => x.filter((y) => y.id !== a.id))}
        >
          Remover
        </Botao>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-1">
        <h1 className="texto-titulo-pagina">Nova Auditoria</h1>
        <p className="texto-corpo max-w-prose text-pretty text-grafite">
          Envie XMLs de NF-e e NFS-e de {empresa.nomeCurto}. Cada documento é verificado contra o
          XSD e conferido com a Classificação confirmada dos Itens e com a Simulação esperada.
        </p>
      </header>

      {gratuito ? (
        <ExplicacaoPro empresa={empresa} />
      ) : (
        <RegiaoComEstados
          estado="completo"
          vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
          erro={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
        >
          <div className="flex max-w-4xl flex-col gap-8">
            {refazer && (
              <Aviso tom="info" titulo={`Refazendo a Auditoria ${refazer.numero}`}>
                Os {refazer.documentos} documentos já enviados são conferidos de novo, com as
                Classificações confirmadas hoje. Não precisa enviar os arquivos outra vez.
              </Aviso>
            )}

            <Secao titulo="1. Arquivos">
              <Campo
                rotulo="XMLs de NF-e e NFS-e, ou um ZIP com os XMLs"
                ajuda={`Um ou vários XMLs, ou um ZIP. Cada XML até ${tamanho(LIMITE_XML)}; cada ZIP até ${tamanho(LIMITE_ZIP)} e ${LIMITE_DOCUMENTOS} documentos.`}
                erro={
                  ignorados.length
                    ? `Só XML ou ZIP: ${ignorados.join(", ")} não foi adicionado.`
                    : undefined
                }
              >
                {(p) => (
                  <CampoArquivo
                    {...p}
                    multiple
                    accept=".xml,.zip"
                    disabled={enviando}
                    onChange={(e) => {
                      const novos: Arquivo[] = [];
                      const fora: string[] = [];
                      for (const f of Array.from(e.target.files ?? [])) {
                        const r = avaliar(f);
                        if ("rejeitado" in r) fora.push(r.rejeitado);
                        else novos.push(r);
                      }
                      setIgnorados(fora);
                      adicionar(novos);
                      e.target.value = "";
                    }}
                  />
                )}
              </Campo>
              <div className="flex flex-wrap items-center gap-2">
                <span className="texto-legenda text-grafite">
                  Neste protótipo, use um exemplo em vez de escolher arquivos:
                </span>
                <Botao variante="fantasma" disabled={enviando} onClick={() => trocar(exemplos.um)}>
                  Um XML
                </Botao>
                <Botao
                  variante="fantasma"
                  disabled={enviando}
                  onClick={() => trocar(exemplos.vinte4)}
                >
                  24 XMLs
                </Botao>
                <Botao variante="fantasma" disabled={enviando} onClick={() => trocar(exemplos.zip)}>
                  Um ZIP
                </Botao>
                <Botao
                  variante="fantasma"
                  disabled={enviando}
                  onClick={() => trocar(exemplos.erros)}
                >
                  Arquivos com problema
                </Botao>
              </div>
              {comErro.length > 0 && (
                <Aviso
                  tom="erro"
                  titulo={`${comErro.length} ${comErro.length === 1 ? "arquivo não pode" : "arquivos não podem"} seguir`}
                >
                  Remova {comErro.length === 1 ? "o arquivo" : "os arquivos"} ou troque por outro.
                  Os demais seguem normalmente.
                </Aviso>
              )}
              {arquivos.length > 0 && (
                <TabelaDensa
                  rotulo="Arquivos escolhidos"
                  colunas={colunas}
                  linhas={arquivos}
                  idDa={(a) => a.id}
                  rotuloDaLinha={(a) => a.nome}
                  alturaMaxima={arquivos.length > 8 ? "max-h-72" : "max-h-none"}
                />
              )}
            </Secao>

            <Secao titulo="2. O que vai acontecer">
              <Definicoes
                itens={[
                  { rotulo: "Empresa atendida", valor: empresa.razaoSocial },
                  {
                    rotulo: "Arquivos que seguem",
                    valor: validos.length ? (
                      <span>
                        {reuso ? (
                          reuso.nome
                        ) : (
                          <>
                            <span className="texto-numero">{xmls}</span> XML,{" "}
                            <span className="texto-numero">{zips}</span> ZIP
                          </>
                        )}
                      </span>
                    ) : (
                      "Nenhum arquivo escolhido"
                    ),
                  },
                  {
                    rotulo: "Documentos",
                    valor: validos.length ? (
                      <span className="texto-numero">
                        {contagemExata
                          ? formatarInteiro(documentos)
                          : `${formatarInteiro(documentos)} ou mais, o ZIP é aberto ao iniciar`}
                      </span>
                    ) : (
                      "Nenhum"
                    ),
                  },
                  {
                    rotulo: "Versão das tabelas",
                    valor: (
                      <span>
                        A vigente na data de cada documento. A vigente hoje é{" "}
                        <span className="texto-codigo">{versaoVigente.id}</span>.
                      </span>
                    ),
                  },
                  {
                    rotulo: "O que é conferido",
                    valor:
                      "Estrutura contra o XSD, Classificação confirmada de cada Item e valores de CBS, IBS e IS contra a Simulação esperada.",
                  },
                ]}
              />
              <p className="texto-legenda max-w-prose text-grafite">
                Item do documento sem Classificação confirmada no catálogo deixa o documento como
                não conferido, e dá para adicioná-lo ao catálogo no relatório.
              </p>
            </Secao>

            <section aria-labelledby="passo-iniciar" className="flex flex-col gap-3">
              <h2 id="passo-iniciar" className="texto-titulo-secao border-b border-divisor pb-2">
                3. Iniciar
              </h2>
              {enviando && (
                <FaixaTarefa
                  titulo="Enviando os arquivos"
                  feitos={envio}
                  total={validos.length || 24}
                  unidade="arquivos"
                  podeSair={false}
                  versaoRotulo="Versões das tabelas, a vigente na data de cada documento:"
                  versaoId={versaoVigente.id}
                />
              )}
              {!enviando && (
                <>
                  <p className="texto-legenda max-w-prose text-grafite">
                    Depois do envio a Auditoria segue em segundo plano: você pode sair da tela e o
                    Conferai avisa em Avisos ao terminar. O relatório fica neste endereço.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Botao variante="primario" disabled={!validos.length} onClick={iniciar}>
                      {validos.length
                        ? `Iniciar a Auditoria${contagemExata ? ` de ${formatarInteiro(documentos)} ${documentos === 1 ? "documento" : "documentos"}` : ""}`
                        : "Iniciar a Auditoria"}
                    </Botao>
                    <Botao asChild variante="fantasma">
                      <Link href={base}>Voltar às Auditorias</Link>
                    </Botao>
                  </div>
                  {!validos.length && (
                    <p className="texto-legenda text-grafite">
                      Escolha ao menos um arquivo sem problema para iniciar.
                    </p>
                  )}
                </>
              )}
            </section>
            <p className="texto-legenda text-grafite">
              <Link href={base} className={link}>
                Ver as Auditorias de {empresa.nomeCurto}
              </Link>
            </p>
          </div>
        </RegiaoComEstados>
      )}
    </div>
  );
};
