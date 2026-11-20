"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { NomeTabela, VersaoListada } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";

export const link = "text-nota underline underline-offset-2 rounded-sm";
export const nomes: Record<NomeTabela, string> = {
  ncm: "NCM",
  nbs: "NBS",
  cst: "CST",
  cclasstrib: "cClassTrib",
  aliquotas: "Alíquotas",
  "fundamentacao-legal": "Fundamentação legal",
};
export const semEstado = { titulo: "", descricao: "", acao: { rotulo: "", href: "" } };

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// Decisão da #16: o Gratuito consulta só a Versão vigente; o histórico completo é do Pro.
export const AvisoDoGratuito = () => (
  <Aviso
    tom="aviso"
    titulo="O Plano Gratuito consulta só a Versão vigente das tabelas"
    acao={
      <Botao asChild variante="secundario">
        <Link href="/conta/plano">Ver Plano</Link>
      </Botao>
    }
  >
    O histórico completo de Versões, a consulta por data e a comparação entre Versões são do Plano
    Pro.
  </Aviso>
);

// `desde`: data da última sincronização. Nas telas ainda ilustrativas (T5, T6) fica a data fixa dos dados
// de exemplo; nas ligadas à API é a data de publicação da Versão vigente (ainda não há sincronização).
export const Desatualizadas = ({
  versao,
  desde = "12/11/2026",
}: {
  versao: VersaoListada;
  desde?: string;
}) => <AvisoTabelasDesatualizadas ultimaSincronizacao={desde} versaoId={nomeDaVersao(versao)} />;

// Erro de uma consulta à API: a tela some com os dados e diz o que houve, com a ação de repetir.
export const RegiaoDeErro = ({ titulo, href }: { titulo: string; href: string }) => (
  <RegiaoComEstados
    estado="erro"
    erro={{
      titulo,
      descricao: "O servidor não respondeu. Nada foi alterado.",
      acao: { rotulo: "Tentar de novo", href },
    }}
    vazio={semEstado}
  >
    {null}
  </RegiaoComEstados>
);

// Tabela ou parte da tela que ainda não tem API: os dados são de exemplo e a tela diz isso.
export const AvisoIlustrativo = ({ children }: { children: ReactNode }) => (
  <Aviso tom="aviso" titulo="Dados ilustrativos">
    {children}
  </Aviso>
);

// Nenhuma Versão guardada: a carga inicial ainda não rodou.
export const RegiaoSemVersao = () => (
  <RegiaoComEstados
    estado="vazio"
    vazio={{
      titulo: "As tabelas ainda não foram carregadas",
      descricao:
        "A carga inicial das tabelas oficiais ainda não terminou. Volte em alguns minutos.",
      acao: { rotulo: "Verificar de novo", href: "/tabelas" },
    }}
    erro={semEstado}
  >
    {null}
  </RegiaoComEstados>
);
