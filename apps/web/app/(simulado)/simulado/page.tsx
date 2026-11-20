import type { Metadata } from "next";
import { PainelSimulado } from "../../../componentes/telas/simulado";
import { api } from "../../../dominio/api";
import { um } from "../../../prototipo/params";
import { falhaDePagamento, fimDaTolerancia } from "./acoes";

export const metadata: Metadata = { title: "Painel de desenvolvimento" };

const situacoes = {
  nenhuma: "Sem Assinatura",
  ativa: "Ativa",
  cancelada: "Cancelada, o Pro segue até o fim do período",
  pagamento_pendente: "Pagamento pendente, em prazo de tolerância",
};

export default async function PainelDeDesenvolvimento({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const resultado = um((await searchParams).resultado);
  const { plano, assinatura } = await api.meuPlano();
  return (
    <PainelSimulado
      plano={plano === "pro" ? "Pro" : "Gratuito"}
      situacao={situacoes[assinatura.estado]}
      resultado={resultado === "feito" || resultado === "sem-assinatura" ? resultado : undefined}
      falhaDePagamento={falhaDePagamento}
      fimDaTolerancia={fimDaTolerancia}
    />
  );
}
