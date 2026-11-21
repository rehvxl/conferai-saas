import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { ContasEPlanos } from "../../../../componentes/telas/admin";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../../dominio/api";
import { listarConcessoes, listarContasDoAdmin } from "../../../../dominio/fonte";
import {
  ehDonoDoProduto,
  limiteDeGastoDaContaDaApi,
  listarConcessoesDaApi,
  listarContasDaApi,
} from "../../../../dominio/fonte-api";
import { inteiro, lista, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";
import { ajustarLimiteDeGasto, concederPlano, revogarPlano } from "./acoes";

export const metadata: Metadata = { title: "Contas e Planos" };

// Só o dono do produto; para qualquer outra Conta a rota responde "não encontrado" (6.13). Com `API_URL`
// a lista, o histórico e as escritas vêm da API; sem ela, dos dados ilustrativos do protótipo.
export default async function ContasEPlanosPagina({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const integrada = apiIntegrada();
  const s = integrada
    ? "completo"
    : simulado(query, ["completo", "carregando", "erro", "nao-dono"]);
  if (!(await ehDonoDoProduto()) || s === "nao-dono") notFound();
  const [pagina, concessoes] = integrada
    ? await Promise.all([
        listarContasDaApi({
          q: um(query.q),
          plano: um(query.plano),
          origem: um(query.origem),
          pagina: inteiro(query.pagina),
        }),
        listarConcessoesDaApi(),
      ])
    : await Promise.all([
        listarContasDoAdmin({
          q: um(query.q),
          plano: lista(query.plano),
          origem: lista(query.origem),
          pagina: inteiro(query.pagina),
        }),
        listarConcessoes(),
      ]);
  const encontrada = pagina.linhas.find((c) => c.id === um(query.conta)) ?? null;
  const aberta =
    integrada && encontrada
      ? { ...encontrada, limiteDeGasto: await limiteDeGastoDaContaDaApi(encontrada.id) }
      : encontrada;
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!integrada && (
        <ControlesPrototipo
          base="/admin/contas"
          params={query}
          estados={[
            "completo",
            "carregando",
            "erro",
            { valor: "nao-dono", rotulo: "Conta que não é a do dono" },
          ]}
        />
      )}
      <CabecalhoPagina
        titulo="Contas e Planos"
        descricao="Quem tem cada Plano, de onde vem e as Contas de teste."
      />
      <ContasEPlanos
        pagina={pagina}
        params={query}
        estado={s}
        contaAberta={aberta}
        concessoes={concessoes}
        acoes={
          integrada
            ? {
                conceder: concederPlano,
                revogar: revogarPlano,
                ajustarLimite: ajustarLimiteDeGasto,
              }
            : undefined
        }
      />
    </div>
  );
}
