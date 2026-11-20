import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { CompararVersoes } from "../../../../../componentes/telas/tabela-versoes";
import { CabecalhoPagina } from "../../../../../componentes/ui/cabecalho-pagina";
import { compararVersoes, listarVersoes, obterVersao } from "../../../../../dominio/fonte";
import { um } from "../../../../../prototipo/params";
import { simulado } from "../../../../../prototipo/simulado";
import { versaoVigenteDe } from "../../../../../prototipo/tabelas";

export const metadata: Metadata = { title: "Comparar Versões das tabelas" };

// Padrão: a anterior e a vigente (5.2, T5).
export default async function Comparar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const versoes = await listarVersoes();
  const vigente = versaoVigenteDe(versoes);
  const para = (await obterVersao(um(query.para) ?? "")) ?? vigente;
  const de = (await obterVersao(um(query.de) ?? "")) ?? versoes[1] ?? vigente;
  const s = simulado(query);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/tabelas/versoes/comparar"
        params={{ de: de.id, para: para.id, ...query }}
        estados={[
          "completo",
          "carregando",
          { valor: "vazio", rotulo: "Sem diferenças" },
          "erro",
          { valor: "limite", rotulo: "Plano Gratuito" },
          "desatualizadas",
        ]}
      />
      <CabecalhoPagina titulo="Comparar Versões das tabelas" />
      <CompararVersoes
        mudancas={await compararVersoes(de.id, para.id)}
        de={de}
        para={para}
        versoes={versoes}
        estado={s}
      />
    </div>
  );
}
