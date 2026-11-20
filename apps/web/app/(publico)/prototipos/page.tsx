import type { Metadata } from "next";
import Link from "next/link";
import { telas, urlDoEstado } from "../../../prototipo/rotas";

export const metadata: Metadata = { title: "Protótipos das ondas 1 a 3" };

// Índice dos protótipos navegáveis das issues #15, #17 e #18. Só da trilha de design; sai quando as telas forem
// ligadas ao backend.
export default function Indice() {
  const grupos = [...new Set(telas.map((t) => t.grupo))];
  return (
    <main id="conteudo" className="contentor flex flex-col gap-10 py-12">
      <header className="flex max-w-3xl flex-col gap-3">
        <h1 className="texto-display">Protótipos das ondas 1 a 3</h1>
        <p className="texto-corpo">
          Rotas reais do painel com os componentes base e os tokens, e dados fictícios e
          ilustrativos: nenhuma Empresa atendida, norma, tabela, valor ou Conta é real e nada foi
          conferido contra a Receita. Cada tela tem os estados de região que{" "}
          <span className="texto-codigo">?simular=</span> mostra. Painel:{" "}
          <Link className="text-nota underline underline-offset-2" href="/empresas">
            Empresas atendidas
          </Link>
          . O atalho{" "}
          <kbd className="texto-codigo rounded-sm border border-borda bg-painel px-1">Ctrl/⌘ K</kbd>{" "}
          abre a busca e a troca de Empresa.
        </p>
      </header>
      {grupos.map((g) => (
        <section key={g} aria-label={g} className="flex flex-col gap-3">
          <h2 className="texto-titulo-pagina border-b border-divisor pb-2">{g}</h2>
          <ul>
            {telas
              .filter((t) => t.grupo === g)
              .map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-divisor py-2"
                >
                  <Link
                    href={t.rota}
                    className="texto-corpo text-nota underline underline-offset-2"
                  >
                    {t.id}, {t.titulo}
                  </Link>
                  {t.comApi && (
                    <span className="texto-legenda text-grafite">
                      ligada à API, sem estado simulado
                    </span>
                  )}
                  <span className="texto-legenda flex flex-wrap gap-x-3 text-grafite">
                    {t.estados
                      .filter((e) => e !== "completo")
                      .map((e) => (
                        <Link
                          key={e}
                          href={urlDoEstado(t.rota, e)}
                          className="text-nota underline underline-offset-2"
                        >
                          {e}
                        </Link>
                      ))}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
