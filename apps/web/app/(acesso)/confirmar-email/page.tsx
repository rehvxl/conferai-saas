import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { ConfirmarEmail } from "../../../componentes/telas/acesso";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Confirmar e-mail" };

export default async function Confirmar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  return (
    <>
      <ControlesPrototipo
        base="/confirmar-email"
        params={params}
        estados={[
          { valor: "completo", rotulo: "Aguardando" },
          { valor: "verificado", rotulo: "Verificado" },
          { valor: "link-invalido", rotulo: "Link inválido" },
        ]}
      />
      <ConfirmarEmail simulado={simulado(params)} />
    </>
  );
}
