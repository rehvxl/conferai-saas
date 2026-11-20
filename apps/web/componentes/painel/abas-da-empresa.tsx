"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { NavegacaoAbas } from "../ui/navegacao-abas";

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
  const aba = (
    href: string,
    rotulo: string,
    chave: string,
    contagem?: number,
    recursoPro = false,
  ) => ({
    href: `${base}${href}${recursoPro && gratuito ? `?simular=${simular}` : ""}`,
    rotulo,
    contagem,
    recursoPro: recursoPro && gratuito,
    atual: secao === chave,
  });
  return (
    <NavegacaoAbas
      rotulo="Seções da Empresa atendida"
      abas={[
        aba("", "Visão geral", ""),
        aba("/itens", "Itens", "itens", totalItens),
        aba("/simulacoes", "Simulações", "simulacoes"),
        aba("/transicao", "Transição", "transicao"),
        aba("/auditorias", "Auditorias", "auditorias", undefined, true),
        aba("/dados", "Dados", "dados"),
      ]}
    />
  );
};
