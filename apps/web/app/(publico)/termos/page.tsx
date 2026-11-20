import type { Metadata } from "next";
import { PaginaLegal } from "../../../componentes/documento-legal";
import { termosDeUso } from "../../../dominio/legal/termos-de-uso";
import { versaoDosTermos } from "../../../dominio/legal/versoes";

export const metadata: Metadata = { title: "Termos de uso" };

// A versão vem da mesma variável de ambiente da API, lida a cada requisição, não no build.
export const dynamic = "force-dynamic";

export default function Pagina() {
  return <PaginaLegal documento={termosDeUso} versao={versaoDosTermos()} />;
}
