"use client";

import type { SessaoStripeSimulada } from "@conferai/contratos";
import Link from "next/link";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { formatarData } from "../../dominio/formatar";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto } from "../ui/campo";
import { Definicoes } from "../ui/definicoes";

// Telas do modo de provedores simulados (`PROVEDORES_SIMULADOS`), só em desenvolvimento: no lugar do Google e
// do Stripe de verdade, com a mesma sequência de passos e sem credenciais. Toda tela leva o aviso de simulado.

type Acao = (formData: FormData) => Promise<void>;

const Titulo = ({ children }: { children: ReactNode }) => (
  <h1 className="texto-titulo-pagina text-balance">{children}</h1>
);

export const AvisoSimulado = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <Aviso tom="aviso" titulo={titulo}>
    {children}
  </Aviso>
);

const link = "text-nota underline underline-offset-2 rounded-sm";

// Botão de envio que fica "carregando" enquanto a ação de servidor roda.
const Envio = ({
  variante = "secundario",
  name,
  value,
  children,
}: {
  variante?: "primario" | "secundario" | "destrutivo";
  name?: string;
  value?: string;
  children: ReactNode;
}) => {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante={variante} name={name} value={value} carregando={pending}>
      {children}
    </Botao>
  );
};

// ---- Google ------------------------------------------------------------------------------------

const CONTAS_DE_EXEMPLO = [
  { email: "ana.contadora@exemplo.teste", verificado: true, rotulo: "Ana, e-mail verificado" },
  { email: "bruno@exemplo.teste", verificado: false, rotulo: "Bruno, e-mail não verificado" },
];

export const ConsentimentoGoogle = ({
  state,
  email,
  invalido,
}: {
  state: string;
  email?: string;
  invalido?: boolean;
}) => (
  <>
    <Titulo>Escolha uma conta do Google</Titulo>
    <AvisoSimulado titulo="Google simulado">
      Esta tela não é do Google: ela existe só no ambiente de desenvolvimento, no lugar do
      consentimento real. O Conferai recebe o e-mail que você escolher aqui, verificado ou não.
    </AvisoSimulado>
    {/* Formulário comum, não ação de servidor: o retorno ao callback tem de ser um redirecionamento do navegador. */}
    <form action="/simulado/google/autorizar" method="post" className="flex flex-col gap-4">
      <input type="hidden" name="state" value={state} />
      <Campo
        rotulo="E-mail"
        erro={invalido ? "Digite um e-mail válido, como nome@escritorio.com.br." : undefined}
      >
        {(p) => (
          <CampoTexto
            {...p}
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={email ?? CONTAS_DE_EXEMPLO[0]?.email}
          />
        )}
      </Campo>
      <Campo rotulo="Nome" opcional>
        {(p) => <CampoTexto {...p} name="nome" autoComplete="off" />}
      </Campo>
      <div className="flex flex-col gap-2">
        <Envio variante="primario" name="verificado" value="sim">
          Continuar com e-mail verificado
        </Envio>
        <Envio name="verificado" value="nao">
          Continuar com e-mail não verificado
        </Envio>
        {/* O mesmo retorno que o Google daria ao negar o acesso. */}
        <Botao asChild variante="fantasma">
          <a
            href={`/contas/auth/callback/google?error=access_denied&state=${encodeURIComponent(state)}`}
          >
            Cancelar
          </a>
        </Botao>
      </div>
    </form>
    <div className="flex flex-col gap-1">
      <p className="texto-rotulo text-grafite">Contas de exemplo</p>
      <ul className="texto-legenda flex flex-col gap-1">
        {CONTAS_DE_EXEMPLO.map((c) => (
          <li key={c.email}>
            <Link
              href={`/simulado/google?${new URLSearchParams({ state, email: c.email })}`}
              className={link}
            >
              {c.rotulo}
            </Link>{" "}
            <span className="texto-codigo text-grafite">{c.email}</span>
          </li>
        ))}
      </ul>
    </div>
  </>
);

// ---- Stripe ------------------------------------------------------------------------------------

export const CheckoutStripe = ({
  email,
  voltar,
  recusado,
  aprovar,
}: {
  email: string;
  voltar: string;
  recusado?: boolean;
  aprovar: Acao;
}) => (
  <>
    <Titulo>Conferai Pro</Titulo>
    <AvisoSimulado titulo="Stripe simulado">
      Esta página não é do Stripe: é o checkout de desenvolvimento. Nenhum cartão é lido e nada é
      cobrado; aprovar envia ao Conferai o mesmo evento assinado que o Stripe enviaria.
    </AvisoSimulado>
    {recusado && (
      <Aviso tom="erro" titulo="Cartão recusado">
        O cartão de teste foi recusado e nada foi cobrado. Tente o cartão aprovado ou cancele.
      </Aviso>
    )}
    <Definicoes
      itens={[
        { rotulo: "Produto", valor: "Conferai Pro" },
        { rotulo: "Valor", valor: <span className="texto-codigo">R$ 99,00 por mês</span> },
        { rotulo: "E-mail", valor: email },
      ]}
    />
    <form action={aprovar} className="flex flex-col gap-2">
      <Envio variante="primario">Pagar com o cartão aprovado (4242 4242 4242 4242)</Envio>
      <Botao asChild>
        <Link href="?recusado=1">Pagar com o cartão recusado (4000 0000 0000 0002)</Link>
      </Botao>
      <Botao asChild variante="fantasma">
        <a href={voltar}>Cancelar e voltar ao Conferai</a>
      </Botao>
    </form>
  </>
);

const situacoes: Record<NonNullable<SessaoStripeSimulada["assinatura"]>["estado"], string> = {
  nenhuma: "Sem Assinatura",
  ativa: "Ativa",
  cancelada: "Cancelada",
  pagamento_pendente: "Pagamento pendente",
};

export const PortalStripe = ({
  assinatura,
  voltar,
  recusado,
  cancelar,
  trocarCartao,
}: {
  assinatura: NonNullable<SessaoStripeSimulada["assinatura"]>;
  voltar: string;
  recusado?: boolean;
  cancelar: Acao;
  trocarCartao: Acao;
}) => {
  const data = (rotulo: string, iso: string | null) =>
    iso ? [{ rotulo, valor: <span className="texto-codigo">{formatarData(iso)}</span> }] : [];
  return (
    <>
      <Titulo>Gerenciar Assinatura</Titulo>
      <AvisoSimulado titulo="Stripe simulado">
        Este não é o portal do Stripe: é o portal de desenvolvimento. Nenhum cartão é lido; cada
        ação envia ao Conferai o evento assinado que o Stripe enviaria.
      </AvisoSimulado>
      {recusado && (
        <Aviso tom="erro" titulo="Cartão recusado">
          O cartão de teste foi recusado. A Assinatura segue como estava.
        </Aviso>
      )}
      <Definicoes
        itens={[
          { rotulo: "Plano", valor: "Conferai Pro, R$ 99,00 por mês" },
          { rotulo: "Situação", valor: situacoes[assinatura.estado] },
          ...data("Próxima cobrança", assinatura.proximaCobranca),
          ...data("Pro até", assinatura.vigenteAte),
          ...data("Atualizar o cartão até", assinatura.prazoDoPagamento),
        ]}
      />
      <div className="flex flex-col gap-2">
        <form action={trocarCartao} className="flex flex-col gap-2">
          <Envio variante="primario">Trocar o cartão (cartão aprovado)</Envio>
        </form>
        <Botao asChild>
          <Link href="?recusado=1">Trocar o cartão (cartão recusado)</Link>
        </Botao>
        {assinatura.estado !== "cancelada" && (
          <form action={cancelar}>
            <Envio variante="destrutivo">Cancelar a Assinatura no fim do período</Envio>
          </form>
        )}
        <Botao asChild variante="fantasma">
          <a href={voltar}>Voltar ao Conferai</a>
        </Botao>
      </div>
    </>
  );
};

export const PortalSemAssinatura = ({ voltar }: { voltar: string }) => (
  <>
    <Titulo>Gerenciar Assinatura</Titulo>
    <AvisoSimulado titulo="Stripe simulado">Esta Conta não tem Assinatura vigente.</AvisoSimulado>
    <Botao asChild variante="fantasma">
      <a href={voltar}>Voltar ao Conferai</a>
    </Botao>
  </>
);

// ---- Painel de desenvolvimento -----------------------------------------------------------------

export const PainelSimulado = ({
  plano,
  situacao,
  resultado,
  falhaDePagamento,
  fimDaTolerancia,
}: {
  plano: string;
  situacao: string;
  resultado?: "feito" | "sem-assinatura";
  falhaDePagamento: Acao;
  fimDaTolerancia: Acao;
}) => (
  <>
    <Titulo>Painel de desenvolvimento</Titulo>
    <AvisoSimulado titulo="Provedores simulados">
      Dispara, na Assinatura da Conta logada, o que o Stripe faria sozinho. Existe só em
      desenvolvimento.
    </AvisoSimulado>
    {resultado === "feito" && (
      <Aviso tom="sucesso" titulo="Evento enviado">
        O Conferai recebeu o webhook assinado. A situação abaixo já reflete o evento.
      </Aviso>
    )}
    {resultado === "sem-assinatura" && (
      <Aviso tom="erro" titulo="Esta Conta não tem Assinatura vigente">
        Assine o Pro em Plano e uso e volte aqui.
      </Aviso>
    )}
    <Definicoes
      itens={[
        { rotulo: "Plano", valor: plano },
        { rotulo: "Assinatura", valor: situacao },
      ]}
    />
    <form action={falhaDePagamento} className="flex flex-col gap-1">
      <Envio>Disparar falha de pagamento</Envio>
      <p className="texto-legenda text-grafite">
        A Assinatura passa a pagamento pendente, o contador recebe o aviso por e-mail e começa o
        prazo de tolerância.
      </p>
    </form>
    <form action={fimDaTolerancia} className="flex flex-col gap-1">
      <Envio>Encerrar o prazo de tolerância</Envio>
      <p className="texto-legenda text-grafite">
        O Stripe encerra a Assinatura depois das tentativas de cobrança e a Conta volta ao Plano
        Gratuito.
      </p>
    </form>
    <Botao asChild variante="fantasma">
      <Link href="/conta/plano">Voltar para Plano e uso</Link>
    </Botao>
  </>
);
