import type { Metadata } from "next";
import { TelaPreferencias } from "../../../../componentes/telas/preferencias";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";

export const metadata: Metadata = { title: "Preferências" };

export default function Preferencias() {
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <CabecalhoPagina titulo="Preferências" />
      <TelaPreferencias />
    </div>
  );
}
