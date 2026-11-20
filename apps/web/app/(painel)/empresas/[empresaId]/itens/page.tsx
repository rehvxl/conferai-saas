import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { TelaItens } from "../../../../../componentes/telas/itens";
import { apiIntegrada, ErroDaApi } from "../../../../../dominio/api";
import { listarItens, obterItem } from "../../../../../dominio/fonte";
import { obterUsoDeClassificacoes } from "../../../../../dominio/fonte-api";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { inteiro, lista, um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Itens");

const estados = [
  "completo",
  "carregando",
  "vazio",
  "erro",
  "limite",
  { valor: "gasto-ia", rotulo: "Limite de gasto de IA" },
  "desatualizadas",
  { valor: "tarefa", rotulo: "Tarefa em segundo plano" },
];

const semItens = {
  linhas: [],
  total: 0,
  pagina: 1,
  paginas: 1,
  contagens: {
    todos: 0,
    semClassificacao: 0,
    sugeridas: 0,
    aRevisar: 0,
    confirmadas: 0,
    afetadosPorVersao: 0,
  },
};

export default async function Itens({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const integrada = apiIntegrada();
  let pagina: Awaited<ReturnType<typeof listarItens>> = semItens;
  let itemAberto: Awaited<ReturnType<typeof obterItem>> = null;
  let uso: Awaited<ReturnType<typeof obterUsoDeClassificacoes>> | undefined;
  let s = integrada
    ? "completo"
    : simulado(
        query,
        estados.map((e) => (typeof e === "string" ? e : e.valor)),
      );
  try {
    [pagina, itemAberto, uso] = await Promise.all([
      listarItens(empresaId, {
        q: um(query.q),
        estado: lista(query.estado),
        afetadosPor: um(query.afetadosPor),
        ordem: um(query.ordem),
        pagina: inteiro(query.pagina),
      }),
      um(query.item) ? obterItem(empresaId, um(query.item) as string) : null,
      integrada ? obterUsoDeClassificacoes() : undefined,
    ]);
    if (uso?.atingido) s = "limite";
  } catch (erro) {
    // Com a API, a falha dela é o estado de erro da tela; sem ela os dados são locais e não falham.
    if (!(erro instanceof ErroDaApi)) throw erro;
    s = "erro";
  }
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/itens`}
          params={query}
          estados={estados}
        />
      )}
      <TelaItens
        empresa={empresa}
        pagina={pagina}
        params={query}
        estado={s}
        versaoVigente={versaoVigente}
        itemAberto={itemAberto}
        tabelasDesatualizadas={s === "desatualizadas"}
        integrado={integrada}
        usoDeClassificacoes={uso}
      />
    </>
  );
}
