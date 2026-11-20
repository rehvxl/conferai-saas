"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useCallback, useMemo, useState } from "react";
import { sair } from "../../dominio/contas";
import { formatarInteiro } from "../../dominio/formatar";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { Logotipo, Simbolo } from "../logotipo";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { DialogoAtalhos, type GrupoDeAtalhos } from "../ui/dialogo-atalhos";
import { IconeBusca } from "../ui/icones";
import { MenuSuspenso } from "../ui/menu-suspenso";
import {
  type DestinoPaleta,
  GatilhoPaleta,
  PaletaComandos,
  useAtalhoPaleta,
} from "../ui/paleta-comandos";
import { ProvedorToasts, ViewportToasts } from "../ui/toast-tarefa";
import { useAtalhosGlobais } from "./atalhos";
import { ProvedorPreferencias, usePreferencias } from "./preferencias";

const link =
  "texto-rotulo inline-flex min-h-(--controle) items-center rounded-sm px-2 text-tinta no-underline hover:bg-realce hover:underline active:bg-divisor aria-[current=page]:underline";

// Destinos da paleta e dos atalhos `g` (arquitetura de informação, 4.2 e 4.3). `i`, `s` e `a` valem para a
// Empresa ativa; sem ela, levam à lista de Empresas atendidas.
const irParaDestinos = (ativaId?: string) => {
  const e = (secao: string) => (ativaId ? `/empresas/${ativaId}/${secao}` : "/empresas");
  return [
    { id: "empresas", rotulo: "Empresas atendidas", atalho: "g e", href: "/empresas" },
    { id: "itens", rotulo: "Itens", atalho: "g i", href: e("itens") },
    { id: "simulacoes", rotulo: "Simulações", atalho: "g s", href: e("simulacoes") },
    { id: "auditorias", rotulo: "Auditorias", atalho: "g a", href: e("auditorias") },
    { id: "tabelas", rotulo: "Tabelas", atalho: "g t", href: "/tabelas" },
    { id: "versoes", rotulo: "Versões das tabelas", atalho: "g v", href: "/tabelas/versoes" },
    { id: "avisos", rotulo: "Avisos", atalho: "g n", href: "/avisos" },
    { id: "conta", rotulo: "Conta e Plano", atalho: "g c", href: "/conta/plano" },
  ];
};

const acoesDaPaleta = (ativaId?: string) => {
  const e = (secao: string) => (ativaId ? `/empresas/${ativaId}/${secao}` : "/empresas");
  return [
    { id: "nova-empresa", rotulo: "Nova Empresa atendida", href: "/empresas/nova" },
    { id: "novo-item", rotulo: "Novo Item", href: e("itens/novo") },
    { id: "importar", rotulo: "Importar planilha", href: e("itens/importar") },
    { id: "nova-simulacao", rotulo: "Nova Simulação", href: e("simulacoes/nova") },
    { id: "nova-auditoria", rotulo: "Nova Auditoria", href: e("auditorias/nova") },
  ];
};

export const gruposDeAtalhos: GrupoDeAtalhos[] = [
  {
    titulo: "Em qualquer tela",
    atalhos: [
      { teclas: "Ctrl/⌘ K", acao: "Busca e comandos" },
      { teclas: "?", acao: "Lista de atalhos" },
      { teclas: "/", acao: "Focar a busca da tela" },
      { teclas: "g e", acao: "Ir para Empresas atendidas" },
      { teclas: "g i", acao: "Ir para Itens da Empresa ativa" },
      { teclas: "g s", acao: "Ir para Simulações da Empresa ativa" },
      { teclas: "g a", acao: "Ir para Auditorias da Empresa ativa" },
      { teclas: "g t", acao: "Ir para Tabelas" },
      { teclas: "g v", acao: "Ir para Versões das tabelas" },
      { teclas: "g n", acao: "Ir para Avisos" },
      { teclas: "g c", acao: "Ir para Conta e Plano" },
      { teclas: "Esc", acao: "Fechar paleta, menu, diálogo ou painel" },
    ],
  },
  {
    titulo: "Listas e tabelas",
    atalhos: [
      { teclas: "j", acao: "Próxima linha" },
      { teclas: "k", acao: "Linha anterior" },
      { teclas: "Enter", acao: "Abrir a linha" },
      { teclas: "x", acao: "Marcar ou desmarcar a linha" },
      { teclas: "Ctrl/⌘ A", acao: "Marcar todas as linhas visíveis" },
    ],
  },
  {
    titulo: "Itens e painel do Item",
    atalhos: [
      { teclas: "n", acao: "Novo Item" },
      { teclas: "i", acao: "Importar planilha" },
      { teclas: "Shift C", acao: "Classificar todos os Itens sem Classificação" },
      { teclas: "c", acao: "Confirmar a Classificação do Item aberto" },
      { teclas: "e", acao: "Corrigir a Classificação" },
      { teclas: "r", acao: "Reabrir uma Classificação confirmada" },
      { teclas: "p", acao: "Pedir a Classificação" },
    ],
  },
  {
    titulo: "Transição da reforma",
    atalhos: [
      { teclas: "n", acao: "Novo Cenário" },
      { teclas: "Shift C", acao: "Comparar os Cenários marcados" },
      { teclas: "Ctrl/⌘ Enter", acao: "Salvar o Cenário" },
    ],
  },
  {
    titulo: "Telas com resultado",
    atalhos: [
      { teclas: "Shift E", acao: "Abrir o menu Exportar" },
      { teclas: "Ctrl/⌘ Enter", acao: "Simular" },
    ],
  },
];

// A Empresa ativa vem do caminho da URL; fora dele o seletor mostra a última, como retorno (D2).
const secaoDe = (caminho: string) => caminho.split("/")[3] ?? "";

// `plano` só vem na tela integrada à API; nos protótipos o Plano é simulado por `?simular=`.
type UsoNaBarra = { usadas: number; limite: number; plano?: "Gratuito" | "Pro" };

const UsoDoPlano = ({ usoPro }: { usoPro: UsoNaBarra }) => {
  const simular = useSearchParams().get("simular");
  const gratuitoSimulado = !usoPro.plano && (simular === "limite" || simular === "gratuito");
  const { usadas, limite } = gratuitoSimulado ? { usadas: 20, limite: 20 } : usoPro;
  const plano = usoPro.plano ?? (gratuitoSimulado ? "Gratuito" : "Pro");
  return (
    <Link href="/conta/plano" className={`${link} gap-2`}>
      <span className="texto-numero">
        {formatarInteiro(usadas)} de {formatarInteiro(limite)}
      </span>
      <span className="max-xl:sr-only">Classificações</span>
      {/* O nome acessível começa pelo texto visível (WCAG 2.5.3). */}
      <span className="sr-only">no mês, {plano}, plano e uso</span>
    </Link>
  );
};

// Pagamento pendente aparece em todo o painel, com a data limite (17, 4.4). Só do protótipo: o estado
// vem de `?simular=pagamento-pendente`; na integração, da Assinatura da Conta.
const FaixaGlobal = () => {
  if (useSearchParams().get("simular") !== "pagamento-pendente") return null;
  return (
    <Aviso
      tom="aviso"
      titulo="O pagamento do Pro falhou. Atualize o cartão até 26/11/2026 para manter o Plano"
      acao={
        <Botao asChild variante="secundario">
          <Link href="/conta/plano?simular=pagamento-pendente">Atualizar cartão</Link>
        </Botao>
      }
      className="rounded-none"
    />
  );
};

const Interior = ({
  empresas,
  avisosNaoLidos,
  donoDoProduto,
  usoPro,
  children,
}: {
  empresas: EmpresaAtendida[];
  avisosNaoLidos: number;
  donoDoProduto: boolean;
  // Ausente quando a API não respondeu: melhor sem o número do que com um número inventado.
  usoPro?: UsoNaBarra;
  children: ReactNode;
}) => {
  const router = useRouter();
  const caminho = usePathname();
  const { empresaId } = useParams<{ empresaId?: string }>();
  const { preferencias } = usePreferencias();
  const [paletaAberta, setPaletaAberta] = useState(false);
  const [atalhosAbertos, setAtalhosAbertos] = useState(false);
  const abrirPaleta = useCallback(() => setPaletaAberta(true), []);
  useAtalhoPaleta(abrirPaleta);
  // Encerra a sessão deste dispositivo; `refresh` descarta o que o servidor guardou da Conta.
  const sairDaConta = async () => {
    await sair().catch(() => undefined);
    router.push("/entrar");
    router.refresh();
  };

  // Carteira vazia (primeiro uso, ou sem sessão numa tela pública): sem Empresa ativa, os destinos por
  // Empresa levam à lista.
  const ativa = empresas.find((e) => e.id === empresaId) ?? empresas.find((e) => !e.arquivada);
  const destinos = useMemo(() => irParaDestinos(ativa?.id), [ativa?.id]);
  const acoes = useMemo(() => acoesDaPaleta(ativa?.id), [ativa?.id]);
  useAtalhosGlobais({
    destinos: Object.fromEntries(destinos.map((d) => [d.atalho.slice(2), d.href])),
    aoPedirAjuda: () => setAtalhosAbertos(true),
  });

  const escolherEmpresa = (e: { id: string }, novaAba: boolean) => {
    // Troca na mesma seção em que o contador estava; filtros e Item aberto não migram (4.2).
    const secao = empresaId ? secaoDe(caminho) : "";
    const destino = `/empresas/${e.id}${secao ? `/${secao}` : ""}`;
    if (novaAba) window.open(destino, "_blank", "noopener");
    else router.push(destino);
  };
  const escolherDestino = (d: DestinoPaleta) => {
    const alvo = [...destinos, ...acoes].find((x) => x.id === d.id);
    if (alvo) router.push(alvo.href);
  };

  const marca = (
    <Link
      href="/empresas"
      aria-label="Conferai, Empresas atendidas"
      className="inline-flex shrink-0 items-center"
    >
      <Simbolo className="size-8 lg:hidden" />
      <Logotipo className="hidden h-7 w-auto lg:block" />
    </Link>
  );
  const seletor = (
    <Botao
      variante="secundario"
      onClick={abrirPaleta}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      className="min-w-0 max-w-full gap-2"
    >
      <IconeBusca className="shrink-0 lg:hidden" />
      <span className="truncate max-lg:sr-only">
        {ativa ? ativa.nomeCurto : "Nenhuma Empresa atendida"}
      </span>
      {ativa && <span className="texto-codigo hidden xl:inline">{ativa.cnpj}</span>}
      {/* O nome acessível começa pelo texto visível (WCAG 2.5.3) e diz o que o botão faz. */}
      <span className="sr-only">
        {ativa
          ? `, trocar de Empresa atendida. Ativa: ${ativa.razaoSocial}, CNPJ ${ativa.cnpj}`
          : ", busca e comandos. Cadastre uma Empresa atendida para começar"}
      </span>
    </Botao>
  );
  const itensDoMenuCompacto = [
    { rotulo: "Empresas atendidas", href: "/empresas" },
    { rotulo: "Tabelas", href: "/tabelas" },
    { rotulo: "Classificação avulsa", href: "/classificacao" },
    { rotulo: "Simulação avulsa", href: "/simulacao" },
    { rotulo: `Avisos${avisosNaoLidos ? ` (${avisosNaoLidos})` : ""}`, href: "/avisos" },
    { rotulo: "Plano e uso", href: "/conta/plano" },
    { rotulo: "Conta", href: "/conta" },
    { rotulo: "Chaves de API", href: "/conta/chaves-api" },
    { rotulo: "Preferências", href: "/conta/preferencias" },
    ...(donoDoProduto ? [{ rotulo: "Administração", href: "/admin/contas", separador: true }] : []),
  ];

  return (
    <div
      data-densidade={preferencias.densidade === "confortavel" ? "confortavel" : undefined}
      className="flex min-h-dvh flex-col bg-papel text-tinta"
    >
      <header className="border-b border-divisor print:hidden">
        <div className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 xl:px-8">
          {marca}
          <div className="min-w-0 flex-1 lg:flex-none">{seletor}</div>
          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              <li>
                <Link
                  href="/empresas"
                  className={link}
                  aria-current={caminho.startsWith("/empresas") ? "page" : undefined}
                >
                  Empresas atendidas
                </Link>
              </li>
              <li>
                <Link
                  href="/tabelas"
                  className={link}
                  aria-current={caminho.startsWith("/tabelas") ? "page" : undefined}
                >
                  Tabelas
                </Link>
              </li>
              <li>
                <MenuSuspenso
                  rotulo="Avulsas"
                  variante="fantasma"
                  gatilho="Avulsas"
                  itens={[
                    { rotulo: "Classificação avulsa", href: "/classificacao" },
                    { rotulo: "Simulação avulsa", href: "/simulacao" },
                  ]}
                />
              </li>
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <div className="hidden 2xl:block">
              <GatilhoPaleta aoClicar={abrirPaleta} />
            </div>
            <div className="hidden items-center gap-1 lg:flex">
              <Link
                href="/avisos"
                className={link}
                aria-current={caminho === "/avisos" ? "page" : undefined}
              >
                Avisos
                {avisosNaoLidos > 0 && (
                  <span className="texto-numero ml-1 rounded-sm bg-realce px-1">
                    {avisosNaoLidos}
                  </span>
                )}
              </Link>
              {usoPro && (
                <Suspense fallback={null}>
                  <UsoDoPlano usoPro={usoPro} />
                </Suspense>
              )}
              <MenuSuspenso
                rotulo="Conta"
                variante="fantasma"
                alinhar="end"
                gatilho="Conta"
                itens={[
                  { rotulo: "Conta", href: "/conta" },
                  { rotulo: "Plano e uso", href: "/conta/plano" },
                  { rotulo: "Chaves de API", href: "/conta/chaves-api" },
                  { rotulo: "Dados e privacidade", href: "/conta/dados" },
                  { rotulo: "Preferências", href: "/conta/preferencias" },
                  { rotulo: "Atalhos", aoEscolher: () => setAtalhosAbertos(true), atalho: "?" },
                  ...(donoDoProduto
                    ? [{ rotulo: "Administração", href: "/admin/contas", separador: true }]
                    : []),
                  { rotulo: "Sair", aoEscolher: sairDaConta, separador: true },
                ]}
              />
            </div>
            <div className="lg:hidden">
              <MenuSuspenso
                rotulo="Menu"
                variante="secundario"
                alinhar="end"
                gatilho="Menu"
                itens={[
                  ...itensDoMenuCompacto,
                  { rotulo: "Sair", aoEscolher: sairDaConta, separador: true },
                ]}
              />
            </div>
          </div>
        </div>
      </header>
      <Suspense fallback={null}>
        <FaixaGlobal />
      </Suspense>
      <main id="conteudo" className="flex min-w-0 flex-1 flex-col">
        {children}
      </main>
      <PaletaComandos
        aberta={paletaAberta}
        aoMudarAberta={setPaletaAberta}
        empresas={empresas}
        ativaId={empresaId}
        irPara={destinos}
        acoes={acoes}
        aoEscolherEmpresa={escolherEmpresa}
        aoEscolherDestino={escolherDestino}
        aoCadastrarComCnpj={(cnpj) => {
          // O CNPJ nunca vai à URL (Q4): viaja no estado da página.
          try {
            sessionStorage.setItem("conferai:cnpj-novo", cnpj);
          } catch {
            // Sem sessionStorage: a tela de cadastro abre vazia.
          }
          router.push("/empresas/nova");
        }}
      />
      <DialogoAtalhos
        aberto={atalhosAbertos}
        aoMudarAberto={setAtalhosAbertos}
        grupos={gruposDeAtalhos}
        hrefPreferencias="/conta/preferencias"
      />
      <ViewportToasts />
    </div>
  );
};

export const PainelShell = (props: {
  empresas: EmpresaAtendida[];
  avisosNaoLidos: number;
  donoDoProduto: boolean;
  // Ausente quando a API não respondeu: melhor sem o número do que com um número inventado.
  usoPro?: UsoNaBarra;
  children: ReactNode;
}) => (
  <ProvedorPreferencias>
    <ProvedorToasts>
      <Interior {...props} />
    </ProvedorToasts>
  </ProvedorPreferencias>
);
