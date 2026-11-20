"use client";

import type { Conta as ContaDaApi } from "@conferai/contratos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ErroDaApi as ErroDaApiNoNavegador,
  iniciarGoogle,
  sairDeTodosOsDispositivos,
} from "../../dominio/contas";
import { formatarData, formatarInteiro } from "../../dominio/formatar";
import {
  consultarExportacao,
  enderecoDoArquivo,
  excluirConta,
  FRASE_DE_EXCLUSAO,
  pedirExportacao,
} from "../../dominio/lgpd";
import type { Assinatura, EstadoDaAssinatura, Uso } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, MensagemErro } from "../ui/campo";
import { Definicoes } from "../ui/definicoes";
import { DialogoConfirmacaoDestrutiva } from "../ui/dialogo-confirmacao";
import { MedidorUso } from "../ui/medidor-uso";
import { RegiaoRolavel } from "../ui/regiao-rolavel";

const link = "text-nota underline underline-offset-2 rounded-sm";
const textoDoEstado: Record<EstadoDaAssinatura, string> = {
  gratuito: "Plano Gratuito, sem cartão",
  processando: "Processando a Assinatura, aguardando a confirmação do pagamento",
  "pro-ativo": "Assinatura do Pro ativa",
  "pro-cancelado": "Assinatura cancelada, o Pro continua até o fim do período pago",
  "pagamento-pendente": "Pagamento pendente",
  "conta-de-teste": "Conta de teste, Plano concedido manualmente",
};

const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex max-w-3xl flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

const erroDaTela = (volta: string) => ({
  titulo: "Não foi possível carregar os dados da Conta",
  descricao: "O servidor não respondeu. Seus dados não foram alterados.",
  acao: { rotulo: "Tentar de novo", href: volta },
});

// ---- C1 Conta ----------------------------------------------------------------------------------

// A identificação nos PDFs (nome do escritório e CRC) do protótipo volta com a exportação em PDF: ainda não
// há onde guardar esses dados, e salvar de mentira seria pior que não mostrar.
export const TelaConta = ({
  conta,
  googleDisponivel,
}: {
  conta: ContaDaApi;
  googleDisponivel: boolean;
}) => {
  const [saiu, setSaiu] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const ligado = (e: ContaDaApi["entradas"][number]) => conta.entradas.includes(e);
  return (
    <div className="flex flex-col gap-8">
      <Secao titulo="Entrada na Conta">
        <Definicoes
          itens={[
            { rotulo: "Nome", valor: conta.nome },
            { rotulo: "E-mail", valor: conta.email },
            {
              rotulo: "E-mail e senha",
              valor: ligado("senha") ? "Ligado a esta Conta" : "Não ligado",
            },
            ...(googleDisponivel || ligado("google")
              ? [
                  {
                    rotulo: "Google",
                    valor: ligado("google")
                      ? "Ligado a esta Conta"
                      : "Não ligado. Entrar com o Google usando este e-mail verificado cai nesta mesma Conta.",
                  },
                ]
              : []),
          ]}
        />
      </Secao>
      <Secao titulo="Sair em todos os dispositivos">
        <p className="texto-corpo max-w-prose text-grafite">
          Encerra a sessão aqui e em qualquer outro aparelho. Use se perder um dispositivo.
        </p>
        {saiu && (
          <Aviso tom="sucesso" titulo="Saímos da Conta em todos os dispositivos">
            <Link href="/entrar" className={link}>
              Entrar de novo
            </Link>
          </Aviso>
        )}
        {falhou && (
          <Aviso tom="erro" titulo="Não foi possível sair agora">
            O servidor não respondeu. As sessões não foram encerradas; tente de novo.
          </Aviso>
        )}
        <div>
          <Botao
            variante="secundario"
            onClick={async () => {
              setFalhou(false);
              try {
                await sairDeTodosOsDispositivos();
                // A sessão desta aba também acabou: a próxima página do painel pede Entrar.
                setSaiu(true);
              } catch {
                setFalhou(true);
              }
            }}
          >
            Sair em todos os dispositivos
          </Botao>
        </div>
      </Secao>
    </div>
  );
};

// ---- C2 Plano e uso ----------------------------------------------------------------------------

const comparacao = [
  ["Empresas atendidas", "1", "Ilimitadas"],
  ["Classificações por mês", "20", "1.000 com IA"],
  ["Simulações por mês", "20", "Ilimitadas"],
  ["Histórico de Versões das tabelas", "Não inclui", "Completo"],
  ["Auditoria", "Não inclui", "Inclui, em desenvolvimento"],
];

// Só na tela integrada à API (os protótipos simulam estes estados por `?simular=`): a pior situação entre os
// limites do mês, se há dado acima do limite do Gratuito, se o Stripe está configurado, o retorno do Stripe
// (`?checkout=`) e as ações de servidor que levam ao checkout e ao portal do assinante.
export type PlanoIntegrado = {
  situacao: "normal" | "proximo" | "atingido";
  acimaDoLimite: boolean;
  assinaturaDisponivel: boolean;
  // Stripe simulado (`PROVEDORES_SIMULADOS`): checkout e portal locais, e o painel de desenvolvimento.
  simulado?: boolean;
  checkout?: string;
  assinar: () => Promise<void>;
  gerenciar: () => Promise<void>;
};

const BotaoDoStripe = ({
  variante,
  children,
}: {
  variante: "primario" | "secundario";
  children: React.ReactNode;
}) => {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante={variante} carregando={pending}>
      {children}
    </Botao>
  );
};

// Botão que leva a uma página do Stripe quando a tela é integrada; nos protótipos é só o botão.
const AcaoDoStripe = ({
  acao,
  variante,
  children,
}: {
  acao?: () => Promise<void>;
  variante: "primario" | "secundario";
  children: React.ReactNode;
}) =>
  acao ? (
    <form action={acao}>
      <BotaoDoStripe variante={variante}>{children}</BotaoDoStripe>
    </form>
  ) : (
    <Botao variante={variante}>{children}</Botao>
  );

// Depois do checkout o Plano muda quando o webhook do Stripe chega: a tela pergunta de novo até aparecer
// (por um minuto; depois disso quem recarrega vê o estado atual).
const AtualizarSozinha = () => {
  const router = useRouter();
  useEffect(() => {
    let tentativas = 0;
    const id = setInterval(() => {
      router.refresh();
      if (++tentativas >= 20) clearInterval(id);
    }, 3000);
    return () => clearInterval(id);
  }, [router]);
  return null;
};

export const TelaPlano = ({
  assinatura,
  uso,
  estado,
  simulado,
  integrado,
}: {
  assinatura: Assinatura;
  uso: Uso;
  estado: string;
  simulado: string;
  integrado?: PlanoIntegrado;
}) => {
  const gratuito = assinatura.plano === "gratuito";
  const acimaDoLimite = integrado?.acimaDoLimite ?? simulado === "gratuito-acima-do-limite";
  const itens = [
    { rotulo: "Plano", valor: gratuito ? "Gratuito" : "Pro, R$ 99 por mês, no cartão" },
    { rotulo: "Situação", valor: textoDoEstado[assinatura.estado] },
    ...(assinatura.proximaCobranca
      ? [
          {
            rotulo: "Próxima cobrança",
            valor: <span className="texto-codigo">{formatarData(assinatura.proximaCobranca)}</span>,
          },
        ]
      : []),
    ...(assinatura.vigenteAte
      ? [
          {
            rotulo: "Pro vigente até",
            valor: <span className="texto-codigo">{formatarData(assinatura.vigenteAte)}</span>,
          },
        ]
      : []),
    ...(assinatura.prazoDoPagamento
      ? [
          {
            rotulo: "Prazo para pagar",
            valor: (
              <span className="texto-codigo">{formatarData(assinatura.prazoDoPagamento)}</span>
            ),
          },
        ]
      : []),
    ...(assinatura.estado === "conta-de-teste"
      ? [
          {
            rotulo: "Concedido em",
            valor: (
              <span className="texto-codigo">{formatarData(assinatura.concedidaEm ?? "")}</span>
            ),
          },
          {
            rotulo: "Fim da concessão",
            valor: assinatura.fimDaConcessao ? (
              <span className="texto-codigo">{formatarData(assinatura.fimDaConcessao)}</span>
            ) : (
              "Até o dono do produto revogar"
            ),
          },
          { rotulo: "Motivo", valor: assinatura.motivoDaConcessao },
        ]
      : []),
  ];
  return (
    <RegiaoComEstados
      estado={estado}
      erro={erroDaTela("/conta/plano")}
      vazio={erroDaTela("/conta/plano")}
      carregando={{ linhas: 6 }}
    >
      <div className="flex flex-col gap-8">
        {integrado?.simulado && (
          <Aviso
            tom="aviso"
            titulo="Stripe simulado"
            acao={
              <Botao asChild>
                <a href="/simulado">Painel de desenvolvimento</a>
              </Botao>
            }
          >
            Assinar e gerenciar levam a páginas locais de desenvolvimento. Nada é cobrado.
          </Aviso>
        )}
        {assinatura.estado === "processando" && (
          <Aviso tom="info" titulo="Processando o pagamento">
            O Plano muda quando o Stripe confirmar. Esta tela se atualiza sozinha, não há nada a
            fazer.
            {integrado && <AtualizarSozinha />}
          </Aviso>
        )}
        {integrado?.checkout === "erro" && (
          <Aviso tom="erro" titulo="Não foi possível abrir o Stripe">
            Nada foi cobrado. Tente de novo em instantes.
          </Aviso>
        )}
        {(integrado ? integrado.checkout === "cancelado" : simulado === "checkout-cancelado") && (
          <Aviso tom="aviso" titulo="O checkout foi cancelado e nada foi cobrado">
            Você continua no Plano Gratuito. Pode assinar quando quiser.
          </Aviso>
        )}
        {assinatura.estado === "pagamento-pendente" && (
          <Aviso
            tom="aviso"
            titulo={`O pagamento falhou. Atualize o cartão até ${formatarData(assinatura.prazoDoPagamento ?? "")}`}
            acao={
              <AcaoDoStripe acao={integrado?.gerenciar} variante="primario">
                Atualizar cartão
              </AcaoDoStripe>
            }
          >
            Depois do prazo a Conta volta ao Plano Gratuito. Seus dados continuam visíveis, só criar
            novos fica bloqueado.
          </Aviso>
        )}
        {integrado && integrado.situacao !== "normal" && !acimaDoLimite && (
          <Aviso
            tom="aviso"
            titulo={
              integrado.situacao === "atingido"
                ? "Você atingiu um limite do Plano"
                : "Você está perto de um limite do Plano"
            }
          >
            {gratuito
              ? "Veja o uso do mês abaixo. O Plano Pro aumenta os limites."
              : "Veja o uso do mês abaixo. O consumo mensal renova no início do próximo mês."}{" "}
            Ler, editar e exportar o que já existe continua.
          </Aviso>
        )}
        {acimaDoLimite && (
          <Aviso tom="aviso" titulo="Seus dados estão acima dos limites do Plano Gratuito">
            Você continua vendo e editando tudo. Só criar Empresas atendidas, Classificações e
            Simulações novas fica bloqueado.
          </Aviso>
        )}
        <Secao titulo="Plano atual">
          <Definicoes itens={itens} />
          <div className="flex flex-wrap gap-2 pt-1">
            {assinatura.estado === "gratuito" && !integrado && (
              <Botao asChild variante="primario">
                <a href="/conta/plano?simular=processando">Assinar o Pro, R$ 99 por mês</a>
              </Botao>
            )}
            {assinatura.estado === "gratuito" &&
              integrado &&
              (integrado.assinaturaDisponivel ? (
                <AcaoDoStripe acao={integrado.assinar} variante="primario">
                  Assinar o Pro, R$ 99 por mês
                </AcaoDoStripe>
              ) : (
                <Botao variante="primario" disabled>
                  Assinar o Pro, R$ 99 por mês
                </Botao>
              ))}
            {(assinatura.estado === "pro-ativo" ||
              assinatura.estado === "pro-cancelado" ||
              (assinatura.estado === "pagamento-pendente" && integrado)) && (
              <AcaoDoStripe
                acao={integrado?.gerenciar}
                variante={assinatura.estado === "pro-cancelado" ? "primario" : "secundario"}
              >
                {assinatura.estado === "pro-cancelado" ? "Renovar o Pro" : "Gerenciar Assinatura"}
              </AcaoDoStripe>
            )}
            {assinatura.estado === "pro-ativo" && (
              <p className="texto-legenda max-w-prose self-center text-grafite">
                Abre o portal do assinante, fora do Conferai: cartão, faturas e cancelamento.
              </p>
            )}
            {assinatura.estado === "conta-de-teste" && (
              <p className="texto-legenda text-grafite">
                Plano concedido manualmente, sem Assinatura e sem portal do assinante.
              </p>
            )}
          </div>
          {gratuito && assinatura.estado === "gratuito" && (
            <p className="texto-legenda text-grafite">
              {integrado && !integrado.assinaturaDisponivel
                ? "A Assinatura do Pro não está disponível neste ambiente: o Stripe não está configurado. O Plano é concedido pelo dono do produto às Contas de teste."
                : "Abre o checkout do Stripe, fora do Conferai. Não há teste do Pro nem plano anual."}
            </p>
          )}
        </Secao>
        <Secao titulo="Uso do mês">
          <div className="grid max-w-xl gap-4">
            <MedidorUso
              rotulo="Empresas atendidas"
              usadas={uso.empresas.usadas}
              limite={uso.empresas.limite}
            />
            <MedidorUso
              rotulo="Classificações"
              usadas={uso.classificacoes.usadas}
              limite={uso.classificacoes.limite}
              renovacao={formatarData(uso.renovaEm)}
            />
            <MedidorUso
              rotulo="Simulações"
              usadas={uso.simulacoes.usadas}
              limite={uso.simulacoes.limite}
              renovacao={formatarData(uso.renovaEm)}
            />
          </div>
          <p className="texto-legenda max-w-prose text-grafite">
            Empresas atendidas arquivadas contam no limite. Classificação e Simulação avulsas também
            consomem o limite do mês. Ler, editar e exportar o que já existe continua em qualquer
            Plano.
          </p>
        </Secao>
        <Secao titulo="O que cada Plano inclui">
          <RegiaoRolavel rotulo="Comparação dos Planos" className="overflow-x-auto">
            <table className="texto-tabela w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-borda">
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Recurso
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Gratuito
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Pro
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparacao.map(([r, g, p]) => (
                  <tr key={r} className="border-b border-divisor">
                    <th scope="row" className="px-3 py-2 font-normal">
                      {r}
                    </th>
                    <td className="px-3 py-2">{g}</td>
                    <td className="px-3 py-2">{p}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </RegiaoRolavel>
        </Secao>
      </div>
    </RegiaoComEstados>
  );
};

// ---- C3 Dados e privacidade --------------------------------------------------------------------

// Instante ISO da API em data e hora de Brasília, para a validade do link da exportação.
const dataEHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });

type FaseDaExportacao =
  | { fase: "ocioso" }
  | { fase: "preparando" }
  | { fase: "pronto"; id: string; expiraEm: string }
  | { fase: "falhou"; motivo: string };

// Pede a exportação e acompanha o job até o ZIP ficar pronto (a cada 1,5 s; o link vale 24 h). Fora da
// integração (protótipo) o arquivo "fica pronto" sozinho, sem chamar a API.
const useExportacao = (integrado: boolean) => {
  const [estado, setEstado] = useState<FaseDaExportacao>({ fase: "ocioso" });
  const [id, setId] = useState<string>();
  useEffect(() => {
    if (!id) return;
    const t = setInterval(async () => {
      try {
        const e = await consultarExportacao(id);
        if (e.status === "pronto") setEstado({ fase: "pronto", id, expiraEm: e.expiraEm });
        if (e.status === "falhou")
          setEstado({ fase: "falhou", motivo: "A montagem do arquivo falhou." });
        if (e.status !== "pendente") setId(undefined);
      } catch {
        // Falha de rede no acompanhamento: tenta de novo no próximo intervalo.
      }
    }, 1_500);
    return () => clearInterval(t);
  }, [id]);
  const pedir = async () => {
    setEstado({ fase: "preparando" });
    if (!integrado) {
      setTimeout(
        () => setEstado({ fase: "pronto", id: "exemplo", expiraEm: new Date().toISOString() }),
        900,
      );
      return;
    }
    try {
      setId((await pedirExportacao()).id);
    } catch (erro) {
      setEstado({
        fase: "falhou",
        motivo:
          erro instanceof ErroDaApiNoNavegador && erro.status === 403
            ? "Aceite os termos vigentes para exportar."
            : "Não foi possível pedir o arquivo.",
      });
    }
  };
  return { estado, pedir };
};

export const TelaDados = ({
  aceitoEm,
  versoes,
  integrado = false,
  estado,
}: {
  aceitoEm: string | null;
  versoes?: { termos: string; politica: string };
  integrado?: boolean;
  estado: string;
}) => {
  const { estado: exportacao, pedir } = useExportacao(integrado);
  return (
    <RegiaoComEstados
      estado={estado}
      erro={erroDaTela("/conta/dados")}
      vazio={erroDaTela("/conta/dados")}
    >
      <div className="flex flex-col gap-8">
        <Secao titulo="Exportar seus dados">
          <p className="texto-corpo max-w-prose text-grafite">
            Um arquivo ZIP com os dados da Conta, das Empresas atendidas, dos Itens, das
            Classificações com o histórico e das Simulações, em JSON, para você não ficar preso ao
            produto. O link vale 24 horas.
          </p>
          {exportacao.fase === "pronto" && (
            <Aviso
              tom="sucesso"
              titulo="O arquivo está pronto"
              acao={
                integrado ? (
                  <Botao asChild variante="primario">
                    <a href={enderecoDoArquivo(exportacao.id)}>Baixar o arquivo (ZIP)</a>
                  </Botao>
                ) : undefined
              }
            >
              {integrado
                ? `O link vale até ${dataEHora(exportacao.expiraEm)}.`
                : "Em produção, o download começa aqui."}
            </Aviso>
          )}
          {exportacao.fase === "falhou" && (
            <Aviso tom="erro" titulo={exportacao.motivo}>
              Nada foi alterado na Conta. Tente de novo em instantes.
            </Aviso>
          )}
          <div>
            <Botao
              variante="secundario"
              carregando={exportacao.fase === "preparando"}
              onClick={pedir}
            >
              {exportacao.fase === "preparando"
                ? "Preparando o arquivo"
                : exportacao.fase === "pronto" || exportacao.fase === "falhou"
                  ? "Exportar de novo"
                  : "Exportar meus dados"}
            </Botao>
          </div>
        </Secao>
        <Secao titulo="Termos aceitos">
          <Definicoes
            itens={[
              {
                rotulo: "Termos de uso e Política de privacidade",
                valor: aceitoEm ? (
                  <>
                    Aceitos em{" "}
                    <span className="texto-codigo">{formatarData(aceitoEm.slice(0, 10))}</span>
                    {versoes && (
                      <>
                        , versões <span className="texto-codigo">{versoes.termos}</span> e{" "}
                        <span className="texto-codigo">{versoes.politica}</span>
                      </>
                    )}
                  </>
                ) : (
                  "Ainda não aceitos"
                ),
              },
            ]}
          />
          <p className="texto-legenda text-grafite">
            <Link href="/termos" className={link}>
              Termos de uso
            </Link>
            ,{" "}
            <Link href="/privacidade" className={link}>
              política de privacidade
            </Link>
            .
          </p>
        </Secao>
        <Secao titulo="Excluir a Conta">
          <p className="texto-corpo max-w-prose text-grafite">
            Apaga a Conta e todos os dados dela. A tela seguinte mostra o que será apagado.
          </p>
          <div>
            <Botao asChild variante="secundario">
              <Link href="/conta/dados/excluir">Excluir Conta</Link>
            </Botao>
          </div>
        </Secao>
      </div>
    </RegiaoComEstados>
  );
};

// ---- C4 Excluir Conta --------------------------------------------------------------------------

type Contagens = { empresas: number; itens: number; classificacoes: number; simulacoes?: number };

// Mensagem do que deu errado, em português, com a ação certa; `null` quando é só a senha em falta.
const motivoDaFalha = (erro: unknown, comSenha: boolean): ReactNode => {
  if (!(erro instanceof ErroDaApiNoNavegador)) return "Não foi possível falar com o servidor.";
  if (erro.status === 502)
    return (
      <Aviso tom="erro" titulo="Não foi possível cancelar a Assinatura no Stripe">
        Nada foi apagado e a Conta continua como estava. Tente de novo em instantes; se persistir,
        cancele a Assinatura em Plano e uso.
      </Aviso>
    );
  if (erro.codigo === "credenciais_invalidas")
    return <MensagemErro>A senha não confere. Tente de novo.</MensagemErro>;
  if (erro.codigo === "credencial_necessaria")
    return comSenha ? (
      <MensagemErro>Informe a sua senha para confirmar.</MensagemErro>
    ) : (
      <MensagemErro>
        Para excluir, entre de novo com o Google: a sua última entrada passou de 15 minutos.
      </MensagemErro>
    );
  if (erro.status === 429)
    return <MensagemErro>Muitas tentativas. Tente de novo em instantes.</MensagemErro>;
  return <MensagemErro>Não foi possível excluir a Conta. Nada foi apagado.</MensagemErro>;
};

export const TelaExcluirConta = ({
  contagens,
  assinaturaAtiva,
  comSenha = true,
  integrado = false,
  estado,
}: {
  contagens: Contagens;
  assinaturaAtiva: boolean;
  // Conta que entra com senha confirma com ela; só com Google, reautentica (até 15 min antes).
  comSenha?: boolean;
  integrado?: boolean;
  estado: string;
}) => {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [executando, setExecutando] = useState(false);
  const [erro, setErro] = useState<ReactNode>(null);
  const [reautenticar, setReautenticar] = useState(false);
  const [excluida, setExcluida] = useState(false);

  const excluir = async () => {
    if (!integrado) return router.push("/");
    setExecutando(true);
    setErro(null);
    try {
      await excluirConta({
        confirmacao: FRASE_DE_EXCLUSAO,
        ...(comSenha && senha && { senha }),
      });
      setAberto(false);
      setExcluida(true);
    } catch (e) {
      setReautenticar(
        e instanceof ErroDaApiNoNavegador && e.codigo === "credencial_necessaria" && !comSenha,
      );
      setErro(motivoDaFalha(e, comSenha));
    } finally {
      setExecutando(false);
    }
  };

  if (excluida)
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <Aviso tom="sucesso" titulo="Conta excluída">
          Apagamos a Conta e todos os dados dela, encerramos as sessões e enviamos um e-mail de
          confirmação.
        </Aviso>
        <div>
          <Botao asChild variante="secundario">
            <a href="/">Ir para a página inicial</a>
          </Botao>
        </div>
      </div>
    );

  return (
    <RegiaoComEstados
      estado={estado}
      erro={erroDaTela("/conta/dados/excluir")}
      vazio={erroDaTela("/conta/dados/excluir")}
    >
      <div className="flex max-w-3xl flex-col gap-6">
        <Secao titulo="O que será apagado">
          <ul className="texto-corpo flex list-disc flex-col gap-1 pl-5">
            <li>
              <span className="texto-numero">{contagens.empresas}</span> Empresas atendidas
            </li>
            <li>
              <span className="texto-numero">{formatarInteiro(contagens.itens)}</span> Itens
            </li>
            <li>
              <span className="texto-numero">{formatarInteiro(contagens.classificacoes)}</span>{" "}
              Classificações, com o histórico
            </li>
            <li>
              {contagens.simulacoes !== undefined && (
                <>
                  <span className="texto-numero">{contagens.simulacoes}</span>{" "}
                </>
              )}
              Simulações
            </li>
          </ul>
          <p className="texto-corpo text-grafite">
            O apagamento é definitivo: não há como desfazer nem recuperar. Exporte seus dados antes,
            em{" "}
            <Link href="/conta/dados" className={link}>
              Dados e privacidade
            </Link>
            .
          </p>
        </Secao>
        <Secao titulo="O que acontece ao excluir">
          <ol className="texto-corpo flex list-decimal flex-col gap-1 pl-5">
            <li>
              {assinaturaAtiva
                ? "A Assinatura do Pro é cancelada no Stripe, para você não ser cobrado depois."
                : "Você não tem Assinatura ativa, então não há cobrança a cancelar."}
            </li>
            <li>
              A Conta e todos os dados dela são apagados, e as sessões em todos os dispositivos
              terminam.
            </li>
            <li>Enviamos um e-mail confirmando a exclusão.</li>
          </ol>
          {assinaturaAtiva && (
            <p className="texto-legenda text-grafite">
              Se o Stripe não responder, nada é apagado e a Assinatura continua como estava.
            </p>
          )}
        </Secao>
        <div>
          <DialogoConfirmacaoDestrutiva
            aberto={aberto}
            aoMudarAberto={(a) => {
              setAberto(a);
              if (!a) {
                setSenha("");
                setErro(null);
                setReautenticar(false);
              }
            }}
            gatilho={<Botao variante="secundario">Excluir Conta</Botao>}
            titulo="Excluir a Conta e todos os dados"
            descricao="Esta ação apaga tudo e não pode ser desfeita."
            consequencias={[
              `${contagens.empresas} Empresas atendidas e ${formatarInteiro(contagens.itens)} Itens`,
              "Classificações, Simulações e o histórico de cada uma",
              "O aceite dos termos e o acesso à Conta",
              ...(assinaturaAtiva ? ["A Assinatura do Pro, cancelada no Stripe"] : []),
            ]}
            digitar={FRASE_DE_EXCLUSAO}
            rotuloConfirmar="Excluir a Conta"
            executando={executando}
            campos={
              comSenha ? (
                <Campo rotulo="Sua senha" ajuda="Confirma que é você.">
                  {(a) => (
                    <CampoTexto
                      {...a}
                      type="password"
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                    />
                  )}
                </Campo>
              ) : (
                <p className="texto-legenda text-grafite">
                  Você entra só com o Google. Se a última entrada passou de 15 minutos, o Conferai
                  pede para entrar de novo antes de excluir.
                </p>
              )
            }
            erro={
              erro && (
                <div className="flex flex-col gap-2">
                  {erro}
                  {reautenticar && (
                    <div>
                      <Botao
                        variante="secundario"
                        onClick={async () => {
                          const { url } = await iniciarGoogle("/conta/dados/excluir");
                          window.location.assign(url);
                        }}
                      >
                        Entrar de novo com o Google
                      </Botao>
                    </div>
                  )}
                </div>
              )
            }
            aoConfirmar={excluir}
          />
        </div>
      </div>
    </RegiaoComEstados>
  );
};
