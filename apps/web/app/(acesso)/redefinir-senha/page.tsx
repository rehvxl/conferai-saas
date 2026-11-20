import type { Metadata } from "next";
import { RedefinirSenha } from "../../../componentes/telas/acesso";
import { um } from "../../../prototipo/params";

export const metadata: Metadata = { title: "Redefinir senha" };

// O token vem do e-mail, é de uso único e de vida curta; quem decide se vale é a API ao salvar a senha.
export default async function Redefinir({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  return <RedefinirSenha token={um((await searchParams).token)} />;
}
