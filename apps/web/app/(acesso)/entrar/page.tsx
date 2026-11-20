import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { FormularioEntrar } from "../../../componentes/telas/acesso";
import { um } from "../../../prototipo/params";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  return (
    <>
      <ControlesPrototipo
        base="/entrar"
        params={params}
        estados={[
          "completo",
          { valor: "credenciais", rotulo: "Credenciais inválidas" },
          { valor: "nao-confirmado", rotulo: "E-mail não confirmado" },
          { valor: "google-nao-verificado", rotulo: "Google sem e-mail verificado" },
        ]}
      />
      <FormularioEntrar simulado={simulado(params)} proximo={um(params.proximo)} />
    </>
  );
}
