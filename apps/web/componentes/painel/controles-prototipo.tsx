import Link from "next/link";
import { montarUrl, type Params } from "../../prototipo/params";
import { rotulosSimulados } from "../../prototipo/simulado";
import { cn } from "../ui/cn";

type Opcao = { valor: string; rotulo?: string };

// Só dos protótipos: troca o estado simulado da tela (`?simular=`), mantendo os outros parâmetros.
// Fica no fluxo da página, nunca fixo, para não cobrir o foco (WCAG 2.4.11).
export const ControlesPrototipo = ({
  base,
  params,
  estados,
}: {
  base: string;
  params: Params;
  estados: (string | Opcao)[];
}) => {
  const atual = (Array.isArray(params.simular) ? params.simular[0] : params.simular) ?? "completo";
  const opcoes = estados.map((e) => (typeof e === "string" ? { valor: e } : e));
  return (
    <aside
      aria-label="Controles do protótipo"
      className="texto-legenda flex flex-wrap items-center gap-x-3 gap-y-1 bg-painel px-3 py-1.5 text-grafite print:hidden"
    >
      <p>Protótipo com dados ilustrativos, nenhum é real. Estado simulado da tela:</p>
      <ul className="flex flex-wrap gap-1">
        {opcoes.map((o) => {
          const ativo = o.valor === atual;
          return (
            <li key={o.valor}>
              <Link
                href={montarUrl(base, params, {
                  simular: o.valor === "completo" ? undefined : o.valor,
                  pagina: undefined,
                })}
                replace
                aria-current={ativo ? "true" : undefined}
                className={cn(
                  "texto-rotulo inline-flex min-h-6 items-center rounded-sm px-2 text-nota underline underline-offset-2 hover:bg-realce",
                  ativo && "bg-realce text-tinta no-underline",
                )}
              >
                {o.rotulo ?? rotulosSimulados[o.valor as keyof typeof rotulosSimulados] ?? o.valor}
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
};
