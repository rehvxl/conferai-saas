import Link from "next/link";
import { Botao } from "./botao";
import { Logotipo, Simbolo } from "./logotipo";

const navLink =
  "texto-rotulo inline-flex min-h-[var(--controle)] items-center px-2 text-tinta underline-offset-4 hover:bg-realce hover:underline active:bg-painel aria-[current=page]:underline";

// Cabeçalho das páginas públicas (P1, P2). Destinos: Preços, Simulador, Entrar e a ação de cadastro.
export const CabecalhoPublico = ({ atual }: { atual?: "precos" | "simulador" }) => (
  <header className="border-b border-divisor">
    <div className="contentor flex min-h-16 items-center justify-between gap-4">
      <Link href="/" aria-label="Conferai, página inicial" className="inline-flex items-center">
        <Simbolo className="size-8 sm:hidden" />
        <Logotipo className="hidden h-7 w-auto sm:block" />
      </Link>
      <nav aria-label="Principal">
        <ul className="flex items-center gap-1 sm:gap-2">
          <li>
            <Link
              href="/precos"
              className={navLink}
              aria-current={atual === "precos" ? "page" : undefined}
            >
              Preços
            </Link>
          </li>
          <li>
            <Link
              href="/simulador"
              className={navLink}
              aria-current={atual === "simulador" ? "page" : undefined}
            >
              Simulador
            </Link>
          </li>
          <li>
            <Link href="/entrar" className={navLink}>
              Entrar
            </Link>
          </li>
          <li>
            <Botao href="/cadastro" variante="secundario">
              <span className="sm:hidden">Cadastrar</span>
              <span className="hidden sm:inline">Começar no Plano Gratuito</span>
            </Botao>
          </li>
        </ul>
      </nav>
    </div>
  </header>
);
