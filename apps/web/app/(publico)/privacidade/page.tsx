import type { Metadata } from "next";
import { PaginaLegal } from "../../../componentes/documento-legal";
import { politicaDePrivacidade } from "../../../dominio/legal/politica-de-privacidade";
import { versaoDaPolitica } from "../../../dominio/legal/versoes";

export const metadata: Metadata = { title: "Política de privacidade" };

// A versão vem da mesma variável de ambiente da API, lida a cada requisição, não no build.
export const dynamic = "force-dynamic";

export default function Pagina() {
  return <PaginaLegal documento={politicaDePrivacidade} versao={versaoDaPolitica()} />;
}
