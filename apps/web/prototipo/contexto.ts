import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listarVersoes, obterEmpresa } from "../dominio/fonte";

// Empresa e Versão vigente de uma tela dentro de `/empresas/:empresaId/...`. Empresa de outra Conta ou
// inexistente responde "não encontrado" (CODING_STANDARDS.md, Isolamento entre Contas).
export const contextoDaEmpresa = async (empresaId: string) => {
  const [empresa, versoes] = await Promise.all([obterEmpresa(empresaId), listarVersoes()]);
  if (!empresa) notFound();
  const vigente = versoes.find((v) => v.vigente) ?? (versoes[0] as (typeof versoes)[number]);
  return { empresa, versaoVigente: vigente };
};

// Título da aba: "Seção, Nome curto da Empresa, Conferai" (4.1); o CNPJ nunca entra no título.
export const tituloDaEmpresa =
  (secao: string) =>
  async ({ params }: { params: Promise<{ empresaId: string }> }): Promise<Metadata> => {
    const e = await obterEmpresa((await params).empresaId);
    return { title: `${secao}, ${e?.nomeCurto ?? ""}` };
  };
