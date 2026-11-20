"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { formatarMoeda } from "../../dominio/formatar";
import { xmlDeExemplo } from "../../dominio/ilustrativo/onda4";
import type { CasoDeReferencia, ResultadoDaValidacao } from "../../dominio/tipos-onda4";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { AreaTexto, Campo, CampoTexto, Select } from "../ui/campo";
import { CampoArquivo } from "../ui/campo-arquivo";
import { IconeDivergente, IconeVerificar } from "../ui/icones";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { Codigo } from "./desenvolvedores";
import { Secao } from "./tabelas-comum";

type Resultado = "conforme" | "divergente" | "invalido";
const link = "text-nota underline underline-offset-2 rounded-sm";

const Situacao = ({ confere }: { confere: boolean }) =>
  confere ? (
    <span className="inline-flex items-center gap-1">
      <IconeVerificar width={14} height={14} />
      Confere
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-erro-texto">
      <IconeDivergente width={14} height={14} />
      Diverge
    </span>
  );

// ---- Casos de referência (85) ------------------------------------------------------------------

const CasosDeReferencia = ({ casos }: { casos: CasoDeReferencia[] }) => {
  const [aberto, setAberto] = useState<string | null>(null);
  const caso = casos.find((c) => c.id === aberto);
  const colunas: Coluna<CasoDeReferencia>[] = [
    { id: "id", titulo: "Caso", celula: (c) => <span className="texto-codigo">{c.id}</span> },
    {
      id: "operacao",
      titulo: "Operação",
      celula: (c) => (
        <span className="flex flex-col">
          <span>{c.titulo}</span>
          <span className="texto-legenda text-grafite">{c.operacao}</span>
        </span>
      ),
    },
    {
      id: "cbs",
      titulo: "CBS esperada",
      tipo: "numero",
      celula: (c) => formatarMoeda(c.esperado.cbs),
    },
    {
      id: "ibs",
      titulo: "IBS esperado",
      tipo: "numero",
      celula: (c) => formatarMoeda(c.esperado.ibs),
    },
    {
      id: "is",
      titulo: "IS esperado",
      tipo: "numero",
      celula: (c) => formatarMoeda(c.esperado.is),
    },
    {
      id: "acao",
      titulo: "Ação",
      celula: (c) => (
        <Botao variante="secundario" onClick={() => setAberto(c.id)}>
          Executar
          <span className="sr-only"> o caso {c.id}</span>
        </Botao>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="texto-corpo max-w-xl text-grafite">
        Cada caso tem a operação e os valores que a sua integração precisa reproduzir. Execute o
        caso para ver a resposta da API e compare com a do seu sistema.
      </p>
      <TabelaDensa
        rotulo="Casos de referência"
        colunas={colunas}
        linhas={casos}
        idDa={(c) => c.id}
        rotuloDaLinha={(c) => `${c.id}, ${c.titulo}`}
        alturaMaxima="max-h-none"
        atalhos={false}
      />
      <div role="status" className="flex flex-col gap-3 empty:hidden">
        {caso && (
          <>
            <h3 className="texto-titulo-bloco">Resposta do caso {caso.id}</h3>
            <BlocoRastreabilidade
              versao={caso.versao}
              baseLegal={caso.baseLegal}
              extras={[
                { rotulo: "Chave", valor: <span className="texto-codigo">cf_test_Qm4x…</span> },
              ]}
            />
            <Codigo rotulo={`Resposta da API para ${caso.id}`}>
              {JSON.stringify(
                {
                  versaoTabelas: caso.versao,
                  cClassTrib: caso.esperado.cClassTrib,
                  totais: { cbs: caso.esperado.cbs, ibs: caso.esperado.ibs, is: caso.esperado.is },
                },
                null,
                2,
              )}
            </Codigo>
          </>
        )}
      </div>
    </div>
  );
};

// ---- Gerar grupos XML (84) ---------------------------------------------------------------------

const GerarGrupos = ({ casos }: { casos: CasoDeReferencia[] }) => {
  const [cClassTrib, setCClassTrib] = useState("900001");
  const [valor, setValor] = useState("1000.00");
  const [uf, setUf] = useState("SP");
  const [erro, setErro] = useState(false);
  const [gerado, setGerado] = useState(false);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^\d{6}$/.test(cClassTrib) && /^\d+\.\d{2}$/.test(valor);
    setErro(!ok);
    setGerado(ok);
  };
  const versao = (casos[0] as CasoDeReferencia).versao;
  return (
    <div className="flex flex-col gap-4">
      <p className="texto-corpo max-w-xl text-grafite">
        Informe os dados da operação e receba os grupos de CBS, IBS e IS prontos para a nota.
      </p>
      <form noValidate onSubmit={enviar} className="flex max-w-xl flex-col gap-4">
        <Campo
          rotulo="cClassTrib"
          ajuda="Seis dígitos."
          erro={
            erro && !/^\d{6}$/.test(cClassTrib)
              ? "Informe os seis dígitos do cClassTrib."
              : undefined
          }
        >
          {(p) => (
            <CampoTexto
              {...p}
              inputMode="numeric"
              className="texto-codigo"
              value={cClassTrib}
              onChange={(e) => setCClassTrib(e.target.value)}
            />
          )}
        </Campo>
        <Campo
          rotulo="Valor do Item"
          ajuda="Texto decimal com duas casas, com ponto: 1000.00."
          erro={erro && !/^\d+\.\d{2}$/.test(valor) ? "Use o formato 1000.00." : undefined}
        >
          {(p) => (
            <CampoTexto
              {...p}
              inputMode="decimal"
              className="texto-codigo"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="UF de destino">
          {(p) => (
            <Select
              {...p}
              value={uf}
              onValueChange={setUf}
              opcoes={["SP", "MG", "RJ"].map((u) => ({ valor: u, rotulo: u }))}
            />
          )}
        </Campo>
        <div>
          <Botao variante="primario" type="submit">
            Gerar grupos XML
          </Botao>
        </div>
      </form>
      <div role="status" className="flex flex-col gap-3 empty:hidden">
        {gerado && (
          <>
            <BlocoRastreabilidade versao={versao} extras={[{ rotulo: "Destino", valor: uf }]} />
            <Codigo rotulo="Grupos gerados">{xmlDeExemplo}</Codigo>
            <p className="texto-legenda max-w-prose text-grafite">
              Leiaute de protótipo, não conferido contra a nota técnica. O valor de exemplo vem do
              caso de referência R-01.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

// ---- Verificar XML (85) ------------------------------------------------------------------------

const exemplos: { valor: Resultado; rotulo: string }[] = [
  { valor: "conforme", rotulo: "XML conforme" },
  { valor: "divergente", rotulo: "XML com divergência" },
  { valor: "invalido", rotulo: "XML com estrutura inválida" },
];

const VerificarXml = ({
  validacoes,
  inicial,
}: {
  validacoes: Record<Resultado, ResultadoDaValidacao>;
  inicial?: Resultado;
}) => {
  const [texto, setTexto] = useState(inicial ? xmlDeExemplo : "");
  const [escolhido, setEscolhido] = useState<Resultado | null>(inicial ?? null);
  const [vazio, setVazio] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(inicial ?? null);
  const verificar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) {
      setVazio(true);
      setResultado(null);
      return;
    }
    setVazio(false);
    setResultado(escolhido ?? "conforme");
  };
  const r = resultado ? validacoes[resultado] : null;
  const divergencias = r?.valores.filter((v) => v.esperado !== v.encontrado).length ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <p className="texto-corpo max-w-xl text-grafite">
        Cole o XML de um documento ou escolha o arquivo. Primeiro vem a estrutura (XSD); depois, se
        a estrutura estiver certa, os valores de CBS, IBS e IS contra o esperado.
      </p>
      <form noValidate onSubmit={verificar} className="flex max-w-3xl flex-col gap-4">
        <Campo
          rotulo="XML do documento"
          erro={vazio ? "Cole um XML ou escolha um arquivo para verificar." : undefined}
        >
          {(p) => (
            <AreaTexto
              {...p}
              rows={8}
              className="texto-codigo"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setEscolhido(null);
              }}
            />
          )}
        </Campo>
        <Campo rotulo="Ou escolha o arquivo" ajuda="Arquivo .xml de NF-e ou NFS-e.">
          {(p) => <CampoArquivo {...p} accept=".xml,text/xml" />}
        </Campo>
        <div className="flex flex-wrap items-center gap-2">
          <Botao variante="primario" type="submit">
            Verificar XML
          </Botao>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="texto-legenda text-grafite">
            Só do protótipo: preencher com um exemplo e ver o resultado de cada caso.
          </legend>
          <div className="flex flex-wrap gap-2">
            {exemplos.map((x) => (
              <Botao
                key={x.valor}
                variante="fantasma"
                onClick={() => {
                  setTexto(xmlDeExemplo);
                  setEscolhido(x.valor);
                  setVazio(false);
                }}
              >
                {x.rotulo}
              </Botao>
            ))}
          </div>
        </fieldset>
      </form>
      <div role="status" className="flex flex-col gap-4 empty:hidden">
        {r && resultado && (
          <>
            <h3 className="texto-titulo-bloco">Resultado da verificação</h3>
            {r.estrutura.ok ? (
              <Aviso tom="sucesso" titulo="Estrutura válida">
                O XML segue o leiaute da Versão das tabelas abaixo.
              </Aviso>
            ) : (
              <>
                <Aviso tom="erro" titulo={`Estrutura inválida, ${r.estrutura.erros.length} erros`}>
                  Os valores não foram conferidos: corrija a estrutura e verifique de novo.
                </Aviso>
                <TabelaDensa
                  rotulo="Erros de estrutura"
                  colunas={[
                    { id: "linha", titulo: "Linha", tipo: "numero", celula: (e) => e.linha },
                    { id: "mensagem", titulo: "Erro", celula: (e) => e.mensagem },
                  ]}
                  linhas={r.estrutura.erros}
                  idDa={(e) => String(e.linha)}
                  rotuloDaLinha={(e) => `linha ${e.linha}`}
                  alturaMaxima="max-h-none"
                  atalhos={false}
                />
              </>
            )}
            {r.estrutura.ok && (
              <>
                {divergencias > 0 ? (
                  <Aviso
                    tom="erro"
                    titulo={`${divergencias} ${divergencias === 1 ? "divergência" : "divergências"} em ${r.valores.length} campos conferidos`}
                  >
                    O esperado vem da Simulação da operação na Versão das tabelas abaixo.
                  </Aviso>
                ) : (
                  <Aviso
                    tom="sucesso"
                    titulo={`Os ${r.valores.length} campos conferidos batem com o esperado`}
                  >
                    Conferência feita contra a Simulação da operação na Versão das tabelas abaixo.
                  </Aviso>
                )}
                <TabelaDensa
                  rotulo="Valores conferidos"
                  colunas={[
                    {
                      id: "campo",
                      titulo: "Campo",
                      celula: (v) => <span className="texto-codigo">{v.campo}</span>,
                    },
                    {
                      id: "esperado",
                      titulo: "Esperado",
                      tipo: "numero",
                      celula: (v) => v.esperado,
                    },
                    {
                      id: "encontrado",
                      titulo: "Encontrado",
                      tipo: "numero",
                      celula: (v) => v.encontrado,
                    },
                    {
                      id: "situacao",
                      titulo: "Situação",
                      celula: (v) => <Situacao confere={v.esperado === v.encontrado} />,
                    },
                  ]}
                  linhas={r.valores}
                  idDa={(v) => v.campo}
                  rotuloDaLinha={(v) => v.campo}
                  alturaMaxima="max-h-none"
                  atalhos={false}
                />
              </>
            )}
            <BlocoRastreabilidade versao={r.versao} />
          </>
        )}
      </div>
    </div>
  );
};

export const TelaSandbox = ({
  aba,
  estado,
  xmlInicial,
  casos,
  validacoes,
}: {
  aba: "casos" | "gerar" | "verificar";
  estado: string;
  // Só dos protótipos: abre a verificação já com o resultado de um dos exemplos.
  xmlInicial?: Resultado;
  casos: CasoDeReferencia[];
  validacoes: Record<Resultado, ResultadoDaValidacao>;
}) => (
  <RegiaoComEstados
    estado={estado}
    carregando={{ titulo: "Abrindo o sandbox", linhas: 5 }}
    vazio={{
      titulo: "Você ainda não tem uma chave de sandbox",
      descricao:
        "O sandbox responde só a chaves de sandbox. Crie uma em Chaves de API e volte aqui para rodar os casos de referência.",
      acao: { rotulo: "Criar chave de sandbox", href: "/conta/chaves-api" },
    }}
    erro={{
      titulo: "O sandbox não respondeu",
      descricao: "Nada foi enviado nem gasto. Tente de novo em instantes.",
      acao: { rotulo: "Tentar de novo", href: "/desenvolvedores/sandbox" },
    }}
  >
    <div className="flex flex-col gap-6">
      <p className="texto-legenda text-grafite">
        Chave de sandbox em uso: <span className="texto-codigo">cf_test_Qm4x…</span>, ERP
        Faturamento, homologação.{" "}
        <Link href="/conta/chaves-api" className={link}>
          Chaves de API
        </Link>
      </p>
      <Secao
        titulo={
          aba === "casos"
            ? "Casos de referência"
            : aba === "gerar"
              ? "Gerar grupos XML"
              : "Verificar XML"
        }
      >
        {aba === "casos" && <CasosDeReferencia casos={casos} />}
        {aba === "gerar" && <GerarGrupos casos={casos} />}
        {aba === "verificar" && <VerificarXml validacoes={validacoes} inicial={xmlInicial} />}
      </Secao>
    </div>
  </RegiaoComEstados>
);
