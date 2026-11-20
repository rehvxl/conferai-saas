import type { Metadata } from "next";
import { FormularioCadastro } from "../../../componentes/telas/acesso";
import { obterProvedores } from "../../../dominio/sessao";

export const metadata: Metadata = { title: "Criar Conta" };

export default async function Cadastro() {
  const { google, simulado } = await obterProvedores();
  return <FormularioCadastro google={google} googleSimulado={simulado} />;
}
