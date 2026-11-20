import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AbasDaEmpresa } from "../../../../componentes/painel/abas-da-empresa";
import { obterEmpresa } from "../../../../dominio/fonte";

// Cabeçalho da Empresa atendida (camada 2 da navegação): razão social, CNPJ e regime, com as abas.
// Empresa de outra Conta ou inexistente responde "não encontrado", sem confirmar que existe.
export default async function LayoutDaEmpresa({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ empresaId: string }>;
}) {
  const { empresaId } = await params;
  const empresa = await obterEmpresa(empresaId);
  if (!empresa) notFound();
  return (
    <>
      <div className="border-b border-divisor bg-painel print:hidden">
        <div className="flex flex-col gap-2 px-4 pt-3 xl:px-8">
          <nav aria-label="Migalhas" className="texto-legenda text-grafite">
            <Link href="/empresas" className="text-nota underline underline-offset-2">
              Empresas atendidas
            </Link>{" "}
            / {empresa.nomeCurto}
          </nav>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="texto-titulo-bloco">{empresa.razaoSocial}</p>
            {empresa.arquivada && (
              <span className="texto-rotulo rounded-sm border border-dashed border-borda px-2 text-grafite">
                Arquivada, só leitura
              </span>
            )}
          </div>
          <p className="texto-legenda text-grafite">
            CNPJ <span className="texto-codigo">{empresa.cnpj}</span>, {empresa.regime},{" "}
            {empresa.municipio}, {empresa.uf}
          </p>
          <AbasDaEmpresa empresaId={empresa.id} totalItens={empresa.totalItens} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 py-6 xl:px-8">{children}</div>
    </>
  );
}
