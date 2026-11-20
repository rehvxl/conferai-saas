"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { abaAuditorias } from "./abas/auditorias";
import { abaDados } from "./abas/dados";
import { abaItens } from "./abas/itens";
import { abaSimulacoes } from "./abas/simulacoes";
import type { AbaDaArea } from "./abas/tipos";
import { abaTransicao } from "./abas/transicao";
import { abaVisaoGeral } from "./abas/visao-geral";

// Cada área declara a sua aba em `abas/<area>.ts`; aqui só se juntam, uma linha por área em ordem alfabética
// (a posição vem do `ordem` de cada uma). Aba nova: arquivo novo em `abas/` e uma linha aqui.
const abasDasAreas: AbaDaArea[] = [
  abaAuditorias,
  abaDados,
  abaItens,
  abaSimulacoes,
  abaTransicao,
  abaVisaoGeral,
].sort((a, b) => a.ordem - b.ordem);

// Abas da Empresa atendida (4.1): Visão geral, Itens, Simulações, Transição, Auditorias, Dados. No Plano
// Gratuito a aba Auditorias aparece com a marca Pro e abre a explicação (D8, Q15). Só do protótipo: o
// Plano vem de `?simular=gratuito`; na integração, da Conta.
export const AbasDaEmpresa = ({
  empresaId,
  totalItens,
}: {
  empresaId: string;
  totalItens: number;
}) => {
  const caminho = usePathname();
  const simular = useSearchParams().get("simular");
  const gratuito = simular === "gratuito" || simular === "limite";
  const base = `/empresas/${empresaId}`;
  const secao = caminho.split("/")[3] ?? "";
  return (
    <NavegacaoAbas
      rotulo="Seções da Empresa atendida"
      abas={abasDasAreas.map((a) => ({
        href: `${base}${a.href}${a.recursoPro && gratuito ? `?simular=${simular}` : ""}`,
        rotulo: a.rotulo,
        contagem: a.contagem?.({ totalItens }),
        recursoPro: !!a.recursoPro && gratuito,
        atual: secao === a.chave,
      }))}
    />
  );
};
