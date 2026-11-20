import Link from "next/link";
import type { ReactNode } from "react";
import { Logotipo } from "../../componentes/logotipo";

// Acesso (A1 a A6): uma coluna estreita, sem barra do painel. Modo Operate, controles de 36 px.
export default function LayoutDeAcesso({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-divisor">
        <div className="flex min-h-16 items-center px-4 xl:px-8">
          <Link href="/" aria-label="Conferai, página inicial" className="inline-flex items-center">
            <Logotipo className="h-7 w-auto" />
          </Link>
        </div>
      </header>
      <main id="conteudo" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-12">
        {children}
      </main>
      <footer className="border-t border-divisor">
        <p className="texto-legenda px-4 py-4 text-grafite xl:px-8">
          Não é um serviço da Receita Federal.{" "}
          <Link href="/termos" className="text-nota underline underline-offset-2">
            Termos de uso
          </Link>
          ,{" "}
          <Link href="/privacidade" className="text-nota underline underline-offset-2">
            política de privacidade
          </Link>
          .
        </p>
      </footer>
    </div>
  );
}
