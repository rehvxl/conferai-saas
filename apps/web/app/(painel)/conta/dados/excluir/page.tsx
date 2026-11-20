import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { TelaExcluirConta } from "../../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../../componentes/ui/cabecalho-pagina";
import { api, apiIntegrada } from "../../../../../dominio/api";
import { listarEmpresasRecentes } from "../../../../../dominio/fonte";
import { exigirContaDoPainel } from "../../../../../dominio/sessao";
import { simulado } from "../../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Excluir Conta" };

export default async function Excluir({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  if (apiIntegrada()) {
    const [conta, plano, { paginacao }, itens] = await Promise.all([
      exigirContaDoPainel(),
      api.meuPlano(),
      api.empresas({ situacao: "todas", tamanhoPagina: 100 }),
      api.contagensDeItens(),
    ]);
    const soma = (f: (c: (typeof itens.empresas)[number]["contagens"]) => number) =>
      itens.empresas.reduce((s, e) => s + f(e.contagens), 0);
    return (
      <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
        <CabecalhoPagina titulo="Excluir Conta" />
        <TelaExcluirConta
          integrado
          estado="completo"
          comSenha={conta.entradas.includes("senha")}
          assinaturaAtiva={plano.origem === "assinatura"}
          contagens={{
            empresas: paginacao.totalItens,
            itens: soma((c) => c.todos),
            classificacoes: soma((c) => c.todos - c.semClassificacao),
          }}
        />
      </div>
    );
  }
  const empresas = await listarEmpresasRecentes();
  const itens = empresas.reduce((s, e) => s + e.totalItens, 0);
  const s = simulado(params, ["completo", "gratuito", "carregando", "erro"]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/conta/dados/excluir"
        params={params}
        estados={[
          { valor: "completo", rotulo: "Com Assinatura ativa" },
          { valor: "gratuito", rotulo: "Sem Assinatura" },
          "carregando",
          "erro",
        ]}
      />
      <CabecalhoPagina titulo="Excluir Conta" />
      <TelaExcluirConta
        contagens={{ empresas: empresas.length, itens, classificacoes: itens, simulacoes: 6 }}
        assinaturaAtiva={s === "completo"}
        comSenha
        estado={s === "carregando" || s === "erro" ? s : "completo"}
      />
    </div>
  );
}
