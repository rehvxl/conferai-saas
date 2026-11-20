"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { formatarData, formatarInteiro } from "../../dominio/formatar";
import type { Assinatura, Conta, EstadoDaAssinatura, Uso } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto } from "../ui/campo";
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

export const TelaConta = ({ conta, estado }: { conta: Conta; estado: string }) => {
  const [escritorio, setEscritorio] = useState(conta.nomeEscritorio);
  const [crc, setCrc] = useState(conta.crc);
  const [salvo, setSalvo] = useState(false);
  const [saiu, setSaiu] = useState(false);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setSalvo(true);
  };
  return (
    <RegiaoComEstados estado={estado} erro={erroDaTela("/conta")} vazio={erroDaTela("/conta")}>
      <div className="flex flex-col gap-8">
        <Secao titulo="Identificação nos PDFs">
          <p className="texto-corpo max-w-prose text-grafite">
            O nome do escritório e o CRC saem no cabeçalho dos PDFs que você exporta. O logotipo do
            escritório entra depois.
          </p>
          <form noValidate onSubmit={enviar} className="flex max-w-xl flex-col gap-4">
            <Campo rotulo="Nome do escritório">
              {(p) => (
                <CampoTexto
                  {...p}
                  value={escritorio}
                  onChange={(e) => {
                    setEscritorio(e.target.value);
                    setSalvo(false);
                  }}
                />
              )}
            </Campo>
            <Campo rotulo="CRC" ajuda="Número de registro no Conselho Regional de Contabilidade.">
              {(p) => (
                <CampoTexto
                  {...p}
                  className="texto-codigo"
                  value={crc}
                  onChange={(e) => {
                    setCrc(e.target.value);
                    setSalvo(false);
                  }}
                />
              )}
            </Campo>
            {salvo && (
              <Aviso tom="sucesso" titulo="Dados salvos">
                Os próximos PDFs já saem com estes dados.
              </Aviso>
            )}
            <div>
              <Botao variante="primario" type="submit">
                Salvar
              </Botao>
            </div>
          </form>
        </Secao>
        <Secao titulo="Entrada na Conta">
          <Definicoes
            itens={[
              { rotulo: "E-mail", valor: conta.email },
              ...conta.provedores.map((p) => ({
                rotulo: p.nome,
                valor: p.ligado
                  ? "Ligado a esta Conta"
                  : "Não ligado. Entrar com o Google usando este e-mail verificado cai nesta mesma Conta.",
              })),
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
          <div>
            <Botao variante="secundario" onClick={() => setSaiu(true)}>
              Sair em todos os dispositivos
            </Botao>
          </div>
        </Secao>
      </div>
    </RegiaoComEstados>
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

export const TelaDados = ({ conta, estado }: { conta: Conta; estado: string }) => {
  const [fase, setFase] = useState<"ocioso" | "preparando" | "pronto">("ocioso");
  return (
    <RegiaoComEstados
      estado={estado}
      erro={erroDaTela("/conta/dados")}
      vazio={erroDaTela("/conta/dados")}
    >
      <div className="flex flex-col gap-8">
        <Secao titulo="Exportar seus dados">
          <p className="texto-corpo max-w-prose text-grafite">
            Um arquivo com Empresas atendidas, Itens, Classificações e Simulações, para você não
            ficar preso ao produto.
          </p>
          {fase === "pronto" && (
            <Aviso tom="sucesso" titulo="O arquivo está pronto">
              Em produção, o download começa aqui e o link também chega em Avisos.
            </Aviso>
          )}
          <div>
            <Botao
              variante="secundario"
              carregando={fase === "preparando"}
              onClick={() => {
                setFase("preparando");
                setTimeout(() => setFase("pronto"), 900);
              }}
            >
              {fase === "preparando" ? "Preparando o arquivo" : "Exportar meus dados"}
            </Botao>
          </div>
        </Secao>
        <Secao titulo="Termos aceitos">
          <Definicoes
            itens={[
              {
                rotulo: "Termos de uso e Política de privacidade",
                valor: (
                  <>
                    Aceitos em{" "}
                    <span className="texto-codigo">{formatarData(conta.aceiteTermosEm)}</span>
                  </>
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

export const TelaExcluirConta = ({
  contagens,
  assinaturaAtiva,
  estado,
}: {
  contagens: { empresas: number; itens: number; classificacoes: number; simulacoes: number };
  assinaturaAtiva: boolean;
  estado: string;
}) => {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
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
              <span className="texto-numero">{contagens.simulacoes}</span> Simulações
            </li>
          </ul>
          <p className="texto-corpo text-grafite">
            Não há como desfazer. Exporte seus dados antes, em{" "}
            <Link href="/conta/dados" className={link}>
              Dados e privacidade
            </Link>
            .
          </p>
        </Secao>
        {assinaturaAtiva && (
          <Aviso
            tom="aviso"
            titulo="Cancele a Assinatura antes de excluir a Conta"
            acao={<Botao variante="secundario">Gerenciar Assinatura</Botao>}
          >
            A exclusão não cancela a cobrança do Pro. Cancele no portal do assinante e volte aqui.
          </Aviso>
        )}
        <div>
          <DialogoConfirmacaoDestrutiva
            aberto={aberto}
            aoMudarAberto={setAberto}
            gatilho={
              <Botao variante="secundario" disabled={assinaturaAtiva}>
                Excluir Conta
              </Botao>
            }
            titulo="Excluir a Conta e todos os dados"
            descricao="Esta ação apaga tudo e não pode ser desfeita."
            consequencias={[
              `${contagens.empresas} Empresas atendidas e ${formatarInteiro(contagens.itens)} Itens`,
              "Classificações, Simulações e o histórico de cada uma",
              "O aceite dos termos e o acesso à Conta",
            ]}
            digitar="EXCLUIR"
            rotuloConfirmar="Excluir a Conta"
            aoConfirmar={() => router.push("/")}
          />
        </div>
      </div>
    </RegiaoComEstados>
  );
};
