import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { ListaDeAuditorias } from "../../../../../componentes/telas/auditorias";
import { listarAuditorias } from "../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { inteiro, um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Auditorias");

const estados = [
  "completo",
  "carregando",
  "vazio",
  "erro",
  { valor: "gratuito", rotulo: "Plano Gratuito" },
  "desatualizadas",
];

export default async function Auditorias({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const periodo = um(query.periodo);
  const situacao = um(query.situacao);
  const dados = await listarAuditorias(empresaId, {
    periodo: periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) ? periodo : undefined,
    situacao:
      situacao === "em-processamento" ||
      situacao === "concluida" ||
      situacao === "concluida-com-erros"
        ? situacao
        : undefined,
    pagina: inteiro(query.pagina),
  });
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/auditorias`}
        params={query}
        estados={estados}
      />
      <ListaDeAuditorias
        empresa={empresa}
        dados={dados}
        params={query}
        estado={simulado(
          query,
          estados.map((e) => (typeof e === "string" ? e : e.valor)),
        )}
        versaoVigente={versaoVigente}
      />
    </>
  );
}
