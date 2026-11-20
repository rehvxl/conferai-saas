import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { RedefinirSenha } from "../../../componentes/telas/acesso";
import { um } from "../../../prototipo/params";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Redefinir senha" };

// O token vem do e-mail, é de uso único e de vida curta; aqui qualquer token vale, exceto no estado
// simulado "link inválido".
export default async function Redefinir({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const valido = !!um(params.token) && simulado(params) !== "link-invalido";
  return (
    <>
      <ControlesPrototipo
        base="/redefinir-senha"
        params={{ token: um(params.token) ?? "exemplo", ...params }}
        estados={[
          { valor: "completo", rotulo: "Link válido" },
          { valor: "link-invalido", rotulo: "Link inválido" },
        ]}
      />
      <RedefinirSenha tokenValido={valido} />
    </>
  );
}
