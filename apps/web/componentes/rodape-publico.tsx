import Link from "next/link";
import { Logotipo } from "./logotipo";

const link =
  "texto-rotulo inline-flex min-h-[var(--controle)] items-center text-nota underline underline-offset-4 hover:bg-realce active:bg-painel";

export const RodapePublico = () => (
  <footer className="border-t border-divisor">
    <div className="contentor flex flex-col gap-8 py-12 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-4">
        <Logotipo className="h-7 w-auto self-start" />
        <p className="texto-legenda max-w-prose text-grafite">
          Não é um serviço da Receita Federal.
        </p>
      </div>
      <nav aria-label="Rodapé">
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          <li>
            <Link href="/precos" className={link}>
              Preços
            </Link>
          </li>
          <li>
            <Link href="/simulador" className={link}>
              Simulador
            </Link>
          </li>
          <li>
            <Link href="/cadastro" className={link}>
              Cadastro
            </Link>
          </li>
          <li>
            <Link href="/termos" className={link}>
              Termos de uso
            </Link>
          </li>
          <li>
            <Link href="/privacidade" className={link}>
              Privacidade
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  </footer>
);
