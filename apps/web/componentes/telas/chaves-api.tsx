"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { formatarData, formatarInteiro } from "../../dominio/formatar";
import { chaveNovaDeExemplo } from "../../dominio/ilustrativo/onda4";
import type { AmbienteDaChave, ChaveDeApi, ConsumoDaApi } from "../../dominio/tipos-onda4";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { IconeVerificar } from "../ui/icones";
import { MedidorUso } from "../ui/medidor-uso";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { Secao } from "./tabelas-comum";

const link = "text-nota underline underline-offset-2 rounded-sm";
const nomeDoAmbiente: Record<AmbienteDaChave, string> = {
  sandbox: "Sandbox",
  producao: "Produção",
};

// Cabeçalhos que toda resposta da API traz (86 e 87). Nomes e formato são proposta do protótipo; o
// OpenAPI gerado dos contratos é quem vai defini-los (CODING_STANDARDS.md, Contratos).
const cabecalhos = [
  {
    nome: "RateLimit-Limit",
    traz: "Requisições permitidas na janela atual, conforme o Plano de API",
    exemplo: "60",
  },
  {
    nome: "RateLimit-Remaining",
    traz: "Requisições que ainda cabem na janela",
    exemplo: "58",
  },
  {
    nome: "RateLimit-Reset",
    traz: "Segundos até a janela recomeçar",
    exemplo: "41",
  },
  {
    nome: "Conferai-Versao-Tabelas",
    traz: "Versão das tabelas que gerou a resposta; mande o mesmo cabeçalho para fixá-la",
    exemplo: "T-0043",
  },
];

const erroDaTela = {
  titulo: "Não foi possível carregar as chaves de API",
  descricao: "O servidor não respondeu. Suas chaves não foram alteradas.",
  acao: { rotulo: "Tentar de novo", href: "/conta/chaves-api" },
};

const SemPlanoDeApi = () => (
  <div className="flex max-w-3xl flex-col gap-4">
    <Aviso
      tom="info"
      titulo="Chaves de API fazem parte do Plano de API"
      acao={
        <Botao asChild variante="secundario">
          <Link href="/conta/plano">Ver Plano</Link>
        </Botao>
      }
    >
      O Plano de API é separado do Gratuito e do Pro e tem limites próprios de requisição. O valor
      ainda não foi definido.
    </Aviso>
    <p className="texto-corpo max-w-xl">
      Com o Plano de API você cria chaves, ganha um ambiente de testes (sandbox) e chama os mesmos
      endpoints que o painel usa, com a Versão das tabelas em toda resposta. A documentação já está
      aberta:{" "}
      <Link href="/desenvolvedores" className={link}>
        documentação da API
      </Link>
      .
    </p>
  </div>
);

export const TelaChavesDeApi = ({
  chaves: inicial,
  consumo,
  estado,
  hoje,
}: {
  chaves: ChaveDeApi[];
  consumo: ConsumoDaApi;
  estado: string;
  hoje: string;
}) => {
  const [chaves, setChaves] = useState(estado === "vazio" ? [] : inicial);
  const [nome, setNome] = useState("");
  const [ambiente, setAmbiente] = useState<AmbienteDaChave>("sandbox");
  const [erroNome, setErroNome] = useState(false);
  const [nova, setNova] = useState<{ nome: string; copiada: boolean } | null>(null);
  const [revogando, setRevogando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const confirmacao = useRef<HTMLDivElement>(null);
  const resultado = useRef<HTMLDivElement>(null);

  // O foco vai ao bloco que acabou de aparecer: quem usa teclado ou leitor de tela não o perde.
  useEffect(() => {
    if (revogando) confirmacao.current?.focus();
  }, [revogando]);
  useEffect(() => {
    if (nova) resultado.current?.focus();
  }, [nova]);

  const criar = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErroNome(true);
      return;
    }
    setChaves([
      {
        id: `k_${chaves.length + 1}x`,
        nome: nome.trim(),
        ambiente,
        prefixo: ambiente === "producao" ? "cf_live_Ex9k" : "cf_test_Ex9k",
        criadaEm: hoje,
      },
      ...chaves,
    ]);
    setNova({ nome: nome.trim(), copiada: false });
    setNome("");
    setErroNome(false);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(chaveNovaDeExemplo);
    } catch {
      // Sem área de transferência: a chave segue à vista para copiar à mão.
    }
    setNova((n) => n && { ...n, copiada: true });
  };

  const revogar = (c: ChaveDeApi) => {
    setChaves((cs) => cs.map((x) => (x.id === c.id ? { ...x, revogadaEm: hoje } : x)));
    setRevogando(null);
    setAviso(`Chave ${c.nome} revogada em ${formatarData(hoje)}.`);
  };
  const pendente = chaves.find((c) => c.id === revogando);

  const colunas: Coluna<ChaveDeApi>[] = [
    { id: "nome", titulo: "Nome", celula: (c) => c.nome },
    { id: "ambiente", titulo: "Ambiente", celula: (c) => nomeDoAmbiente[c.ambiente] },
    { id: "chave", titulo: "Chave", tipo: "codigo", celula: (c) => `${c.prefixo}…` },
    { id: "criada", titulo: "Criada em", tipo: "codigo", celula: (c) => formatarData(c.criadaEm) },
    {
      id: "uso",
      titulo: "Último uso",
      tipo: "codigo",
      celula: (c) => (c.ultimoUso ? formatarData(c.ultimoUso) : "Nunca usada"),
    },
    {
      id: "situacao",
      titulo: "Situação",
      celula: (c) =>
        c.revogadaEm ? (
          <span className="text-grafite">Revogada em {formatarData(c.revogadaEm)}</span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <IconeVerificar width={14} height={14} />
            Ativa
          </span>
        ),
    },
    {
      id: "acao",
      titulo: "Ação",
      celula: (c) =>
        c.revogadaEm ? null : (
          <Botao variante="fantasma" onClick={() => setRevogando(c.id)}>
            Revogar
            <span className="sr-only"> a chave {c.nome}</span>
          </Botao>
        ),
    },
  ];

  if (estado === "sem-plano") return <SemPlanoDeApi />;
  const { usadas, limite } = consumo.requisicoesNoMes;
  const noLimite = estado === "limite";

  return (
    <RegiaoComEstados estado={estado} erro={erroDaTela} vazio={erroDaTela}>
      <div className="flex flex-col gap-8">
        {noLimite && (
          <Aviso
            tom="aviso"
            titulo={`Limite do Plano de API atingido: ${formatarInteiro(limite)} de ${formatarInteiro(limite)} requisições no mês`}
            acao={
              <Botao asChild variante="secundario">
                <Link href="/conta/plano">Ver Plano</Link>
              </Botao>
            }
          >
            Novas requisições respondem com erro 429 e o código LimiteDoPlanoAtingido até a
            renovação em {formatarData(consumo.renovaEm)}. As chaves e o consumo continuam
            consultáveis aqui.
          </Aviso>
        )}

        <Secao titulo="Criar chave">
          <form noValidate onSubmit={criar} className="flex max-w-xl flex-col gap-4">
            <Campo
              rotulo="Nome da chave"
              ajuda="Diga qual sistema vai usá-la, para saber o que quebra se você a revogar."
              erro={erroNome ? "Dê um nome à chave." : undefined}
            >
              {(p) => (
                <CampoTexto
                  {...p}
                  autoComplete="off"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value);
                    setErroNome(false);
                  }}
                />
              )}
            </Campo>
            <Campo
              rotulo="Ambiente"
              ajuda="A chave de sandbox só chama o ambiente de testes e não mexe em dados reais."
            >
              {(p) => (
                <Select
                  {...p}
                  value={ambiente}
                  onValueChange={(v) => setAmbiente(v as AmbienteDaChave)}
                  opcoes={[
                    { valor: "sandbox", rotulo: "Sandbox, para testar a integração" },
                    { valor: "producao", rotulo: "Produção" },
                  ]}
                />
              )}
            </Campo>
            <div>
              <Botao variante="primario" type="submit">
                Criar chave
              </Botao>
            </div>
          </form>
          {nova && (
            <div ref={resultado} tabIndex={-1} className="max-w-2xl">
              <Aviso
                tom="sucesso"
                titulo={`Chave ${nova.nome} criada`}
                acao={
                  <Botao variante="secundario" onClick={copiar}>
                    {nova.copiada ? "Copiada" : "Copiar chave"}
                  </Botao>
                }
              >
                Copie agora. Esta é a única vez que a chave inteira aparece: depois só o começo fica
                visível, e uma chave perdida se substitui por outra. Guarde-a como segredo do seu
                sistema, nunca em código ou em log.
              </Aviso>
              <p className="texto-codigo mt-2 break-all bg-painel px-3 py-2">
                {chaveNovaDeExemplo}
              </p>
              <p className="texto-legenda mt-1 text-grafite">
                Valor de exemplo do protótipo, não é uma chave.
              </p>
            </div>
          )}
        </Secao>

        <Secao titulo="Chaves">
          {pendente && (
            <div ref={confirmacao} tabIndex={-1} className="max-w-2xl">
              <Aviso
                tom="aviso"
                titulo={`Revogar a chave ${pendente.nome}?`}
                acao={
                  <span className="flex gap-2">
                    <Botao variante="secundario" onClick={() => setRevogando(null)}>
                      Cancelar
                    </Botao>
                    <Botao variante="destrutivo" onClick={() => revogar(pendente)}>
                      Revogar chave
                    </Botao>
                  </span>
                }
              >
                O sistema que usa esta chave passa a receber erro 401 na próxima requisição. Não há
                como desfazer: para voltar a integrar, crie outra chave.
              </Aviso>
            </div>
          )}
          <p role="status" className="texto-legenda text-grafite empty:hidden">
            {aviso}
          </p>
          <TabelaDensa
            rotulo="Chaves de API"
            colunas={colunas}
            linhas={chaves}
            idDa={(c) => c.id}
            rotuloDaLinha={(c) => c.nome}
            alturaMaxima="max-h-none"
            atalhos={false}
            regiao={
              chaves.length === 0 ? (
                <div className="flex max-w-prose flex-col gap-1 p-6">
                  <h3 className="texto-titulo-bloco">Você ainda não criou nenhuma chave</h3>
                  <p className="texto-corpo text-grafite">
                    Crie uma chave de sandbox acima para testar a integração. A de produção vem
                    depois, quando os testes passarem.
                  </p>
                </div>
              ) : undefined
            }
          />
        </Secao>

        <Secao titulo="Consumo no Plano de API">
          <div className="flex max-w-xl flex-col gap-4">
            <MedidorUso
              rotulo="Requisições no mês"
              usadas={noLimite ? limite : usadas}
              limite={limite}
              renovacao={formatarData(consumo.renovaEm)}
            />
            <p className="texto-tabela">
              Limite por minuto:{" "}
              <span className="texto-numero">{consumo.requisicoesPorMinuto} requisições</span>.
            </p>
            <p className="texto-legenda max-w-prose text-grafite">
              Limites de protótipo: o valor e os limites do Plano de API ainda não foram definidos.
            </p>
          </div>
        </Secao>

        <Secao titulo="Cabeçalhos de consumo e de versão">
          <p className="texto-corpo max-w-xl text-grafite">
            Toda resposta da API traz estes cabeçalhos. Use-os para dimensionar o seu uso e para
            registrar com que Versão das tabelas cada resultado foi calculado.{" "}
            <Link href="/desenvolvedores" className={link}>
              Ver a documentação
            </Link>
            .
          </p>
          <TabelaDensa
            rotulo="Cabeçalhos das respostas da API"
            colunas={[
              {
                id: "nome",
                titulo: "Cabeçalho",
                celula: (h) => <span className="texto-codigo">{h.nome}</span>,
              },
              { id: "traz", titulo: "O que traz", celula: (h) => h.traz },
              { id: "exemplo", titulo: "Exemplo", tipo: "codigo", celula: (h) => h.exemplo },
            ]}
            linhas={cabecalhos}
            idDa={(h) => h.nome}
            rotuloDaLinha={(h) => h.nome}
            alturaMaxima="max-h-none"
            atalhos={false}
          />
        </Secao>
      </div>
    </RegiaoComEstados>
  );
};
