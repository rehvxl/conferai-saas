import { useRouter } from "expo-router";
import { View } from "react-native";
import { Aviso, Botao, Linha, T, TelaLista } from "../../../componentes/ui";
import { useDados } from "../../../dados/estado";

// M8, Avisos: a lista é o destino de toda notificação do app (97): nova Versão das tabelas afetando
// Itens, lote concluído e Auditoria concluída. Não lido é dito em texto, não só em ponto de cor.
export default function Avisos() {
  const router = useRouter();
  const { avisos, notificacoes, definirNotificacoes } = useDados();
  return (
    <TelaLista
      titulo="Avisos"
      cabecalho={
        notificacoes ? null : (
          <View className="gap-2">
            <Aviso tom="info" titulo="As notificações estão desligadas">
              Ative para saber na hora quando uma nova Versão das tabelas afetar os seus Itens, ou
              quando um lote ou uma Auditoria terminar. Você escolhe no aviso do sistema.
            </Aviso>
            <Botao rotulo="Ativar notificações" onPress={() => definirNotificacoes(true)} />
          </View>
        )
      }
      data={avisos}
      keyExtractor={(a) => a.id}
      ListEmptyComponent={
        <T v="corpo" className="px-4 py-6 text-grafite">
          Nenhum aviso por enquanto.
        </T>
      }
      renderItem={({ item: a }) => (
        <Linha aoPressionar={() => router.push(`/avisos/${a.id}`)}>
          <View className="flex-row items-center gap-2">
            {a.lido ? null : (
              <T v="rotulo" className="text-nota">
                Não lido
              </T>
            )}
            <T v="legenda">{a.em}</T>
          </View>
          <T v={a.lido ? "corpo" : "bloco"}>{a.titulo}</T>
        </Linha>
      )}
    />
  );
}
