"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatarDecimal } from "../../dominio/formatar";
import type { Sincronizacao } from "../../dominio/tabelas";
import type { EstadoDoItem, Simulacao, VersaoTabelas } from "../../dominio/tipos";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import type { ItemMenu } from "../ui/menu-suspenso";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";

export const link = "text-nota underline underline-offset-2 rounded-sm";
export const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
export const estadoVisual = (e: EstadoDoItem) => (e === "sem-classificacao" ? "sugerida" : e);

// Uso do Plano como o aviso de limite precisa; com a API vem de `GET /contas/eu/plano`.
export type UsoDoPlano = {
  usadas: number;
  limite: number;
  plano: string;
  situacao: "normal" | "proximo" | "atingido";
};

// Faixas do contexto da tela (7.4 e 7.7): limite de Simulações do Plano e tabelas possivelmente
// desatualizadas. Com a API vêm do uso e da sincronização reais; nos protótipos, de `?simular=`.
export const AvisosDoContexto = ({
  estado,
  uso,
  sincronizacao,
  versao,
  comLimite = true,
}: {
  estado: string;
  uso?: UsoDoPlano;
  sincronizacao?: Sincronizacao;
  versao: VersaoTabelas;
  comLimite?: boolean;
}) => {
  const doLimite =
    uso ??
    (estado === "limite"
      ? { usadas: 20, limite: 20, plano: "Gratuito", situacao: "atingido" as const }
      : undefined);
  const desde = sincronizacao?.desatualizada
    ? sincronizacao.desde
    : estado === "desatualizadas"
      ? "12/11/2026"
      : undefined;
  return (
    <>
      {comLimite && doLimite && doLimite.situacao !== "normal" && (
        <AvisoLimitePlano
          recurso="simulacao"
          usado={doLimite.usadas}
          limite={doLimite.limite}
          plano={doLimite.plano}
          acao={verPlano}
        />
      )}
      {desde && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao={desde} versaoId={nomeDaVersao(versao)} />
      )}
    </>
  );
};

// Exportar PDF e planilha ainda não existe na API: o menu mostra as opções desabilitadas, com o motivo.
export const exportacaoIndisponivel: ItemMenu[] = ["PDF", "Planilha"].map((rotulo) => ({
  rotulo: `${rotulo}, exportação ainda não disponível`,
  desabilitado: true,
}));
export const dependeDeSugerida = (s: Simulacao) =>
  s.itens.filter((i) => i.estado === "sugerida" || i.estado === "a-revisar");

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

export const AvisoDeDependencia = ({ itens }: { itens: { descricao: string }[] }) => (
  <Aviso
    tom="aviso"
    titulo={`O resultado depende de ${itens.length} ${itens.length === 1 ? "Item com Classificação" : "Itens com Classificação"} apenas sugerida`}
  >
    {itens.map((i) => i.descricao).join("; ")}. Confirme a Classificação no painel do Item para o
    resultado não depender de algo não confirmado.
  </Aviso>
);

// Os textos da memória já vêm formatados ("1.000,00") ou em decimal ("1250.00"): só formata o segundo.
export const formatarDecimalSeNumero = (t: string) =>
  /^\d+\.\d{2}$/.test(t) ? formatarDecimal(t) : t;
export const somar = (...v: string[]) => {
  const c = v
    .reduce((s, t) => s + BigInt(t.replace(".", "")), 0n)
    .toString()
    .padStart(3, "0");
  return `${c.slice(0, -2)}.${c.slice(-2)}`;
};
