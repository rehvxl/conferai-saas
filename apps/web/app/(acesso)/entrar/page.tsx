import type { Metadata } from "next";
import { FormularioEntrar } from "../../../componentes/telas/acesso";
import { obterProvedores } from "../../../dominio/sessao";
import { um } from "../../../prototipo/params";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const { google, simulado } = await obterProvedores();
  return (
    <FormularioEntrar
      google={google}
      googleSimulado={simulado}
      erroDoGoogle={um(params.error)}
      proximo={um(params.proximo)}
    />
  );
}
