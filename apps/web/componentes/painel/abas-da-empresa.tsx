"use client";

import { usePathname } from "next/navigation";
import { NavegacaoAbas } from "../ui/navegacao-abas";

// Abas da Empresa atendida (4.1): Visão geral, Itens, Simulações, Transição, Dados. Auditorias
// (onda 3) entra quando existir; hoje não há o que abrir.
export const AbasDaEmpresa = ({
  empresaId,
  totalItens,
}: {
  empresaId: string;
  totalItens: number;
}) => {
  const caminho = usePathname();
  const base = `/empresas/${empresaId}`;
  const secao = caminho.split("/")[3] ?? "";
  const aba = (href: string, rotulo: string, chave: string, contagem?: number) => ({
    href: `${base}${href}`,
    rotulo,
    contagem,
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
        aba("/dados", "Dados", "dados"),
      ]}
    />
  );
};
