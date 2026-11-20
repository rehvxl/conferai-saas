import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { FormularioCadastro } from "../../../componentes/telas/acesso";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Criar Conta" };

export default async function Cadastro({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  return (
    <>
      <ControlesPrototipo
        base="/cadastro"
        params={params}
        estados={[
          "completo",
          { valor: "google-nao-verificado", rotulo: "Google sem e-mail verificado" },
        ]}
      />
      <FormularioCadastro simulado={simulado(params)} />
    </>
  );
}
