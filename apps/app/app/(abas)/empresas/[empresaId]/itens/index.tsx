import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Filtros, Linha, SeloEstado, T, TelaLista } from "../../../../../componentes/ui";
import { useDados } from "../../../../../dados/estado";
import { empresas } from "../../../../../dados/ilustrativo";
import type { Item } from "../../../../../dados/tipos";

const filtrar = (itens: Item[], f: string) =>
  itens.filter((i) =>
    f === "sem-classificacao"
      ? i.estado === "sem-classificacao"
      : f === "sugerida"
        ? i.estado === "sugerida"
        : f === "a-revisar"
          ? !!i.aRevisar
          : f === "confirmada"
            ? i.estado === "confirmada"
            : f === "afetados"
              ? !!i.afetadoPor
              : true,
  );

// M4, Itens da Empresa atendida, com filtros por estado e a contagem em cada um. `a-revisar` é subconjunto
// de `sugerida` (D5). Lista virtualizada: o catálogo real tem centenas de Itens.
export default function Itens() {
  const { empresaId, estado } = useLocalSearchParams<{ empresaId: string; estado?: string }>();
  const router = useRouter();
  const { itens } = useDados();
  const [filtro, setFiltro] = useState(estado ?? "todos");
  const e = empresas.find((x) => x.id === empresaId);
  const meus = itens.filter((i) => i.empresaId === empresaId);
  const lista = filtrar(meus, filtro);
  const conta = (f: string) => filtrar(meus, f).length;
  return (
    <TelaLista
      titulo="Itens"
      voltar={e?.nomeCurto ?? "Empresa"}
      aoVoltar={() => router.back()}
      cabecalho={
        <Filtros
          rotulo="Filtrar por estado"
          valor={filtro}
          aoMudar={setFiltro}
          opcoes={[
            { valor: "todos", rotulo: "Todos", contagem: meus.length },
            {
              valor: "sem-classificacao",
              rotulo: "Sem Classificação",
              contagem: conta("sem-classificacao"),
            },
            { valor: "sugerida", rotulo: "Sugeridas", contagem: conta("sugerida") },
            { valor: "a-revisar", rotulo: "A revisar", contagem: conta("a-revisar") },
            { valor: "confirmada", rotulo: "Confirmadas", contagem: conta("confirmada") },
            { valor: "afetados", rotulo: "Afetados por nova Versão", contagem: conta("afetados") },
          ]}
        />
      }
      data={lista}
      keyExtractor={(i) => i.id}
      ListEmptyComponent={
        <T v="corpo" className="px-4 py-6 text-grafite">
          Nenhum Item neste filtro.
        </T>
      }
      renderItem={({ item: i }) => (
        <Linha aoPressionar={() => router.push(`/empresas/${empresaId}/itens/${i.id}`)}>
          <T v="corpo">{i.descricao}</T>
          {i.codigos ? <T v="codigo">{i.codigos.ncmNbs}</T> : null}
          <View className="flex-row flex-wrap items-center gap-2">
            <SeloEstado estado={i.aRevisar ? "a-revisar" : i.estado} origem={i.origem} />
            {i.afetadoPor ? <T v="legenda">afetado pela Versão {i.afetadoPor}</T> : null}
          </View>
        </Linha>
      )}
    />
  );
}
