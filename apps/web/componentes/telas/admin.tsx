"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData } from "../../dominio/formatar";
import type { Concessao, ContaDeUso, ContaNaLista } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { useBuscaNaUrl } from "../painel/usar-busca-na-url";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { AreaTexto, Campo, CampoTexto, Select } from "../ui/campo";
import { Definicoes } from "../ui/definicoes";
import { IconeARevisar } from "../ui/icones";
import { PainelMestreDetalhe } from "../ui/mestre-detalhe";
import { Paginacao } from "../ui/paginacao";
import { CampoBuscaTabela, type Coluna, TabelaDensa } from "../ui/tabela";

const link = "text-nota underline underline-offset-2 rounded-sm";
const origemPorExtenso = {
  assinatura: "Assinatura",
  teste: "Conta de teste",
  nenhuma: "Sem Assinatura",
} as const;
const planoPorExtenso = { gratuito: "Gratuito", pro: "Pro" } as const;
const usd = (t: string) => `US$ ${t.replace(".", ",")}`;
const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);
const AvisoDoDono = () => (
  <p className="texto-legenda text-grafite">
    Só o dono do produto vê esta tela. Para qualquer outra Conta o endereço responde “não
    encontrado”. Você vê e-mail, Plano e uso de IA, nunca as Empresas atendidas nem os resultados do
    contador.
  </p>
);

// ---- AD1 Contas e Planos -----------------------------------------------------------------------

// Escritas de AD1 na API (Server Actions). Ausentes nos protótipos, onde a tela só simula o resultado.
export type AcoesDeAdmin = {
  conceder: (contaId: string, motivo: string, fimEm?: string) => Promise<ResultadoDaAcao>;
  revogar: (contaId: string, motivo: string) => Promise<ResultadoDaAcao>;
  ajustarLimite?: (contaId: string, limite: string) => Promise<ResultadoDaAcao>;
};
type ResultadoDaAcao = { ok: true } | { ok: false; erro: string };

export const ContasEPlanos = ({
  pagina,
  params,
  estado,
  contaAberta,
  concessoes,
  acoes,
}: {
  pagina: { linhas: ContaNaLista[]; total: number; pagina: number; paginas: number };
  params: Params;
  estado: string;
  contaAberta: ContaNaLista | null;
  concessoes: Concessao[];
  acoes?: AcoesDeAdmin;
}) => {
  const router = useRouter();
  const base = "/admin/contas";
  const [busca, setBusca] = useBuscaNaUrl(base, params);
  const plano = typeof params.plano === "string" ? params.plano : "todos";
  const origem = typeof params.origem === "string" ? params.origem : "todos";
  const filtrado = !!(busca || plano !== "todos" || origem !== "todos");
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro"
      ? estado
      : pagina.total === 0
        ? filtrado
          ? "vazio-filtro"
          : "vazio"
        : "completo";
  const colunas: Coluna<ContaNaLista>[] = [
    {
      id: "email",
      titulo: "E-mail",
      celula: (c) => (
        <Link href={montarUrl(base, params, { conta: c.id })} scroll={false} className={link}>
          {c.email}
        </Link>
      ),
    },
    { id: "plano", titulo: "Plano", celula: (c) => planoPorExtenso[c.plano] },
    { id: "origem", titulo: "Origem do Plano", celula: (c) => origemPorExtenso[c.origem] },
    { id: "criada", titulo: "Criada em", tipo: "codigo", celula: (c) => formatarData(c.criadaEm) },
  ];
  const lista = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 basis-60">
          <CampoBuscaTabela value={busca} onChange={setBusca} placeholder="E-mail da Conta" />
        </div>
        <Campo rotulo="Plano">
          {(p) => (
            <Select
              {...p}
              value={plano}
              onValueChange={(v) =>
                router.replace(
                  montarUrl(base, params, {
                    plano: v === "todos" ? undefined : v,
                    pagina: undefined,
                  }),
                )
              }
              opcoes={[
                { valor: "todos", rotulo: "Todos os Planos" },
                { valor: "gratuito", rotulo: "Gratuito" },
                { valor: "pro", rotulo: "Pro" },
              ]}
            />
          )}
        </Campo>
        <Campo rotulo="Origem do Plano">
          {(p) => (
            <Select
              {...p}
              value={origem}
              onValueChange={(v) =>
                router.replace(
                  montarUrl(base, params, {
                    origem: v === "todos" ? undefined : v,
                    pagina: undefined,
                  }),
                )
              }
              opcoes={[
                { valor: "todos", rotulo: "Todas" },
                { valor: "assinatura", rotulo: "Assinatura" },
                { valor: "teste", rotulo: "Conta de teste" },
              ]}
            />
          )}
        </Campo>
      </div>
      <TabelaDensa
        rotulo="Contas"
        colunas={colunas}
        linhas={regiao === "completo" ? pagina.linhas : []}
        idDa={(c) => c.id}
        rotuloDaLinha={(c) => c.email}
        aoAbrir={(c) => router.push(montarUrl(base, params, { conta: c.id }))}
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              carregando={{ titulo: "Carregando Contas", linhas: 5 }}
              vazio={{
                titulo: "Nenhuma Conta ainda",
                descricao: "As Contas aparecem aqui assim que alguém se cadastrar.",
                acao: { rotulo: "Ver a página de preços", href: "/precos" },
              }}
              vazioDeFiltro={{
                titulo: "Nenhuma Conta com esses filtros",
                descricao: "Mude a busca ou os filtros.",
                acao: { rotulo: "Limpar filtros", href: base },
              }}
              erro={{
                titulo: "Não foi possível carregar as Contas",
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
          hrefDe={(n) =>
            montarUrl(base, params, { pagina: n === 1 ? undefined : n, conta: undefined })
          }
        />
      )}
    </div>
  );
  return (
    <div className="flex flex-col gap-6">
      <AvisoDoDono />
      <PainelMestreDetalhe
        aberto={!!contaAberta}
        aoFechar={() => router.replace(montarUrl(base, params, { conta: undefined }))}
        tituloDetalhe="Detalhe da Conta"
        lista={lista}
        detalhe={
          contaAberta && <DetalheDaConta key={contaAberta.id} conta={contaAberta} acoes={acoes} />
        }
      />
      <Secao titulo="Histórico de concessões e revogações">
        {concessoes.length === 0 ? (
          <p className="texto-legenda text-grafite">
            Nenhuma concessão nem revogação ainda. Cada uma fica registrada aqui, com o motivo e
            quem fez.
          </p>
        ) : (
          <TabelaDensa
            rotulo="Histórico de concessões e revogações"
            colunas={[
              {
                id: "em",
                titulo: "Data",
                tipo: "codigo",
                celula: (c: Concessao) => formatarData(c.em),
              },
              { id: "conta", titulo: "Conta", celula: (c) => c.contaEmail },
              {
                id: "acao",
                titulo: "Ação",
                celula: (c) => (c.acao === "concedida" ? "Concedida" : "Revogada"),
              },
              { id: "plano", titulo: "Plano", celula: (c) => planoPorExtenso[c.plano] },
              { id: "motivo", titulo: "Motivo", celula: (c) => c.motivo },
              { id: "por", titulo: "Por", celula: (c) => c.por },
            ]}
            linhas={concessoes}
            idDa={(c) => `${c.em}-${c.contaEmail}-${c.acao}`}
            rotuloDaLinha={(c) => `${c.acao} ${c.contaEmail}`}
            alturaMaxima="max-h-none"
          />
        )}
      </Secao>
    </div>
  );
};

const DetalheDaConta = ({ conta, acoes }: { conta: ContaNaLista; acoes?: AcoesDeAdmin }) => {
  // Nos protótipos a tela simula o resultado; integrada, a origem vem da API e a página é recarregada.
  const [origemLocal, setOrigem] = useState(conta.origem);
  const origem = acoes ? conta.origem : origemLocal;
  const [motivo, setMotivo] = useState("");
  const [fim, setFim] = useState("");
  const [erro, setErro] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [limite, setLimite] = useState(conta.limiteDeGasto ?? "");
  const router = useRouter();

  const concluir = async (
    chamada: () => Promise<ResultadoDaAcao>,
    sucesso: string,
    simular: () => void,
  ) => {
    setFalha(null);
    if (!acoes) {
      simular();
      return setMensagem(sucesso);
    }
    setEnviando(true);
    const r = await chamada();
    setEnviando(false);
    if (!r.ok) return setFalha(r.erro);
    setMotivo("");
    setFim("");
    setConfirmando(false);
    setMensagem(sucesso);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="texto-titulo-bloco">{conta.email}</h2>
      <Definicoes
        itens={[
          { rotulo: "Plano", valor: origem === "teste" ? "Pro" : planoPorExtenso[conta.plano] },
          { rotulo: "Origem do Plano", valor: origemPorExtenso[origem] },
          {
            rotulo: "Criada em",
            valor: <span className="texto-codigo">{formatarData(conta.criadaEm)}</span>,
          },
          ...(conta.limiteDeGasto !== undefined
            ? [
                {
                  rotulo: "Limite de gasto de IA",
                  valor: (
                    <>
                      {usd(limite)} por mês
                      {limite !== "0.30" ? ", exceção desta Conta" : ", padrão"}
                    </>
                  ),
                },
              ]
            : []),
        ]}
      />
      {mensagem && <Aviso tom="sucesso" titulo={mensagem} />}
      {falha && <Aviso tom="erro" titulo={falha} />}
      {origem === "assinatura" && (
        <p className="texto-legenda text-grafite">
          A Assinatura paga vem do Stripe e não é editada aqui.
        </p>
      )}
      {origem === "nenhuma" && (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!motivo.trim()) return setErro("Diga o motivo da concessão. Ele fica registrado.");
            void concluir(
              () => (acoes as AcoesDeAdmin).conceder(conta.id, motivo.trim(), fim || undefined),
              "Plano Pro concedido como Conta de teste. Registrado no histórico.",
              () => setOrigem("teste"),
            );
          }}
        >
          <p className="texto-rotulo">Conceder Plano como Conta de teste</p>
          <Campo rotulo="Plano">
            {(p) => <Select {...p} value="pro" opcoes={[{ valor: "pro", rotulo: "Pro" }]} />}
          </Campo>
          <Campo rotulo="Motivo" erro={erro}>
            {(p) => (
              <AreaTexto
                {...p}
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setErro(undefined);
                }}
              />
            )}
          </Campo>
          <Campo rotulo="Fim da concessão" opcional>
            {(p) => (
              <CampoTexto
                {...p}
                type="date"
                className="texto-codigo"
                value={fim}
                onChange={(e) => setFim(e.target.value)}
              />
            )}
          </Campo>
          <div>
            <Botao variante="primario" type="submit" carregando={enviando}>
              Conceder Plano
            </Botao>
          </div>
        </form>
      )}
      {origem === "teste" && !confirmando && (
        <div>
          <Botao variante="secundario" onClick={() => setConfirmando(true)}>
            Revogar Conta de teste
          </Botao>
        </div>
      )}
      {origem === "teste" && confirmando && (
        <form
          noValidate
          className="flex flex-col gap-3 bg-erro-fundo p-3 text-erro-texto"
          onSubmit={(e) => {
            e.preventDefault();
            if (!motivo.trim()) return setErro("Diga o motivo da revogação. Ele fica registrado.");
            void concluir(
              () => (acoes as AcoesDeAdmin).revogar(conta.id, motivo.trim()),
              "Conta de teste revogada. A Conta voltou ao Plano Gratuito.",
              () => {
                setOrigem("nenhuma");
                setConfirmando(false);
              },
            );
          }}
        >
          <p className="texto-rotulo flex items-center gap-2">
            <IconeARevisar />
            Revogar a Conta de teste de {conta.email}?
          </p>
          <p className="texto-legenda">
            A Conta volta ao Plano Gratuito e os dados dela continuam visíveis. O motivo fica no
            histórico.
          </p>
          <Campo rotulo="Motivo da revogação" erro={erro}>
            {(p) => (
              <AreaTexto
                {...p}
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setErro(undefined);
                }}
              />
            )}
          </Campo>
          <div className="flex gap-2">
            <Botao variante="destrutivo" type="submit" carregando={enviando}>
              Confirmar revogação
            </Botao>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>
              Cancelar
            </Botao>
          </div>
        </form>
      )}
      {conta.limiteDeGasto !== undefined && (
        <form
          noValidate
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const ajustar = acoes?.ajustarLimite;
            const sucesso = limite.trim()
              ? `Limite de gasto de IA desta Conta: ${usd(limite)} por mês.`
              : "Limite de gasto de IA desta Conta voltou ao padrão do Plano.";
            if (!ajustar) return setMensagem(sucesso);
            void concluir(
              () => ajustar(conta.id, limite),
              sucesso,
              () => {},
            );
          }}
        >
          <Campo
            rotulo="Limite de gasto de IA desta Conta, US$ por mês"
            ajuda="Exceção ao padrão. Ao atingir, o contador não pede Classificação por IA; a regra da tabela continua."
          >
            {(p) => (
              <CampoTexto
                {...p}
                className="texto-numero w-32 text-right"
                inputMode="decimal"
                value={limite}
                onChange={(e) => setLimite(e.target.value)}
              />
            )}
          </Campo>
          <div>
            <Botao variante="secundario" type="submit">
              Salvar o limite
            </Botao>
          </div>
        </form>
      )}
    </div>
  );
};

// ---- AD2 Uso e custo de IA ---------------------------------------------------------------------

export const UsoEIA = ({
  porPlano,
  contas,
  params,
  estado,
  limitePadrao,
}: {
  porPlano: { gratuito: number; proAssinatura: number; proTeste: number };
  contas: { linhas: ContaDeUso[]; total: number; pagina: number; paginas: number };
  params: Params;
  estado: string;
  // Sem ele (a API não expõe o padrão do Plano) a seção do limite padrão não aparece.
  limitePadrao?: string;
}) => {
  const router = useRouter();
  const base = "/admin/uso";
  const ordem = typeof params.ordem === "string" ? params.ordem : "uso";
  const [limite, setLimite] = useState(limitePadrao ?? "");
  const [salvo, setSalvo] = useState(false);
  const regiao =
    estado === "carregando" || estado === "erro"
      ? estado
      : contas.total === 0
        ? "vazio"
        : "completo";
  const colunas: Coluna<ContaDeUso>[] = [
    { id: "email", titulo: "Conta", celula: (c) => c.email },
    { id: "plano", titulo: "Plano", celula: (c) => planoPorExtenso[c.plano] },
    {
      id: "uso",
      titulo: "Uso de IA no mês",
      tipo: "numero",
      ordenavel: true,
      celula: (c) => c.usoDeIaNoMes,
    },
    {
      id: "custo",
      titulo: "Custo acumulado",
      tipo: "numero",
      ordenavel: true,
      celula: (c) => usd(c.custoDeIaNoMes),
    },
    {
      id: "limite",
      titulo: "Limite de gasto",
      tipo: "numero",
      celula: (c) => usd(c.limiteDeGasto),
    },
    {
      id: "situacao",
      titulo: "Situação",
      celula: (c) =>
        c.limiteAtingido ? (
          <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
            <IconeARevisar width={14} height={14} />
            Limite atingido
          </span>
        ) : (
          "Dentro do limite"
        ),
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      <AvisoDoDono />
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Carregando o uso de IA", linhas: 5 }}
        vazio={{
          titulo: "Nenhuma Conta com uso de IA neste mês",
          descricao: "O uso aparece aqui assim que alguém pedir uma Classificação por IA.",
          acao: { rotulo: "Ver Contas e Planos", href: "/admin/contas" },
        }}
        erro={{
          titulo: "Não foi possível carregar o uso de IA",
          descricao: "O servidor não respondeu. Nada foi alterado.",
          acao: { rotulo: "Tentar de novo", href: base },
        }}
      >
        <Secao titulo="Contas por Plano">
          <Definicoes
            itens={[
              {
                rotulo: "Gratuito",
                valor: <span className="texto-numero">{porPlano.gratuito}</span>,
              },
              {
                rotulo: "Pro, com Assinatura",
                valor: <span className="texto-numero">{porPlano.proAssinatura}</span>,
              },
              {
                rotulo: "Pro, Conta de teste",
                valor: <span className="texto-numero">{porPlano.proTeste}</span>,
              },
            ]}
          />
        </Secao>
        <Secao titulo="Uso e custo de IA por Conta">
          <TabelaDensa
            rotulo="Uso e custo de IA por Conta"
            colunas={colunas}
            linhas={contas.linhas}
            idDa={(c) => c.id}
            rotuloDaLinha={(c) => c.email}
            ordenacao={{ coluna: ordem, sentido: "desc" }}
            aoOrdenar={(c) =>
              router.replace(montarUrl(base, params, { ordem: c, pagina: undefined }))
            }
            alturaMaxima="max-h-none"
          />
          <Paginacao
            pagina={contas.pagina}
            paginas={contas.paginas}
            hrefDe={(n) => montarUrl(base, params, { pagina: n === 1 ? undefined : n })}
          />
        </Secao>
        {limitePadrao !== undefined && (
          <Secao titulo="Limite de gasto de IA">
            <form
              noValidate
              className="flex max-w-xl flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                setSalvo(true);
              }}
            >
              <Campo
                rotulo="Limite padrão por Conta, US$ por mês"
                ajuda="A exceção de uma Conta se define em Contas e Planos. No contador, o efeito aparece na lista de Itens e no painel do Item."
              >
                {(p) => (
                  <CampoTexto
                    {...p}
                    className="texto-numero w-32 text-right"
                    inputMode="decimal"
                    value={limite}
                    onChange={(e) => {
                      setLimite(e.target.value);
                      setSalvo(false);
                    }}
                  />
                )}
              </Campo>
              {salvo && (
                <Aviso tom="sucesso" titulo={`Limite padrão de ${usd(limite)} por mês salvo`} />
              )}
              <div>
                <Botao variante="primario" type="submit">
                  Salvar o limite padrão
                </Botao>
              </div>
            </form>
          </Secao>
        )}
      </RegiaoComEstados>
    </div>
  );
};
