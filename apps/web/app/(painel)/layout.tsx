import type { ReactNode } from "react";
import { PainelShell } from "../../componentes/painel/painel-shell";
import {
  contarAvisosNaoLidos,
  listarEmpresasRecentes,
  obterConta,
  obterUso,
} from "../../dominio/fonte";

// Painel: barra superior global, paleta Ctrl/⌘ K e atalhos. Os dados do shell vêm da fonte, como os de
// qualquer tela; na integração, da sessão da Conta.
export default async function LayoutDoPainel({ children }: { children: ReactNode }) {
  const [empresas, naoLidos, conta, uso] = await Promise.all([
    listarEmpresasRecentes(),
    contarAvisosNaoLidos(),
    obterConta(),
    obterUso("pro-ativo"),
  ]);
  return (
    <PainelShell
      empresas={empresas}
      avisosNaoLidos={naoLidos}
      donoDoProduto={conta.dono}
      usoPro={{ usadas: uso.classificacoes.usadas, limite: uso.classificacoes.limite ?? 0 }}
    >
      {children}
    </PainelShell>
  );
}
