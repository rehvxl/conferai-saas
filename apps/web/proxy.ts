import { type NextRequest, NextResponse } from "next/server";
import { ROTA_PROTEGIDA } from "./dominio/rota-protegida";

// URL da API vista pelo servidor da web (rede interna em produção). Lida a cada requisição, não no build.
const API = process.env.API_INTERNA_URL ?? process.env.API_URL ?? "http://localhost:3001";

// O navegador só fala com esta origem: `/contas/*` segue para a API daqui. Assim o cookie da sessão
// pertence à web (o servidor do Next também o enxerga), não há CORS e o callback do Google volta por aqui.
//
// O resto do `matcher` é o painel (as Tabelas ficam de fora: são consulta pública): sem cookie de sessão
// vai a Entrar, com o destino em `proximo`. É só o atalho; quem confere a sessão de verdade é o layout do
// painel, que age quando este cabeçalho marca a rota como protegida. O cookie ganha o prefixo `__Secure-`
// em HTTPS, daí o `endsWith`.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/contas/")) return NextResponse.rewrite(new URL(pathname + search, API));
  if (!request.cookies.getAll().some((c) => c.name.endsWith("conferai.session_token"))) {
    const entrar = request.nextUrl.clone();
    entrar.pathname = "/entrar";
    entrar.search = `?proximo=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(entrar);
  }
  const cabecalhos = new Headers(request.headers);
  cabecalhos.set(ROTA_PROTEGIDA, "1");
  return NextResponse.next({ request: { headers: cabecalhos } });
}

export const config = {
  matcher: [
    "/contas/:path*",
    "/empresas/:path*",
    "/conta/:path*",
    "/avisos/:path*",
    "/classificacao/:path*",
    "/simulacao/:path*",
    "/admin/:path*",
  ],
};
