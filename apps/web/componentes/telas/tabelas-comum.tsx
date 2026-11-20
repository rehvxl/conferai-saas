"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { NomeTabela, VersaoDasTabelas } from "../../dominio/tipos";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";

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

export const Desatualizadas = ({ versao }: { versao: VersaoDasTabelas }) => (
  <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versao.id} />
);
