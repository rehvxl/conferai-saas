import { headers } from "next/headers";
import type { ReactNode } from "react";
import { PainelShell } from "../../componentes/painel/painel-shell";
import { apiIntegrada } from "../../dominio/api";
import { contarAvisosNaoLidos, listarEmpresasRecentes, obterUso } from "../../dominio/fonte";
import { ehDonoDoProduto, obterUsoNaBarra, seSemApiOuSessao } from "../../dominio/fonte-api";
import { ROTA_PROTEGIDA } from "../../dominio/rota-protegida";
import { exigirContaDoPainel } from "../../dominio/sessao";

// Painel: barra superior global, paleta Ctrl/⌘ K e atalhos. Os dados do shell vêm da fonte, como os de
// qualquer tela. Com `API_URL`, o dono do produto e o uso do Plano vêm da sessão da Conta (sem sessão ficam
// de fora: as telas da Conta é que levam ao login); o resto ainda é dado ilustrativo até os módulos de cada
// tela chegarem.
export default async function LayoutDoPainel({ children }: { children: ReactNode }) {
  // Painel exige sessão (e o aceite da versão vigente dos termos); as Tabelas, consulta pública, não.
  if ((await headers()).has(ROTA_PROTEGIDA)) await exigirContaDoPainel();
  const [empresas, naoLidos, dono, usoNaBarra] = await Promise.all([
    listarEmpresasRecentes(true).catch(seSemApiOuSessao([])),
    contarAvisosNaoLidos(),
    ehDonoDoProduto(true).catch(seSemApiOuSessao(false)),
    apiIntegrada()
      ? obterUsoNaBarra().catch(seSemApiOuSessao(undefined))
      : obterUso("pro-ativo").then((u) => ({
          usadas: u.classificacoes.usadas,
          limite: u.classificacoes.limite ?? 0,
        })),
  ]);
  return (
    <PainelShell
      empresas={empresas}
      avisosNaoLidos={naoLidos}
      donoDoProduto={dono}
      usoPro={usoNaBarra}
    >
      {children}
    </PainelShell>
  );
}
