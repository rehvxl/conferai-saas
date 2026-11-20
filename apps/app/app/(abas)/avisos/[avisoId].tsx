import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { Aviso, Botao, T, Tela } from "../../../componentes/ui";
import { useDados } from "../../../dados/estado";

// Destino da notificação (97). A Auditoria concluída traz o resumo e remete à web: a spec do app não
// lista Auditoria (suposição 8 da arquitetura de informação).
export default function DetalheDoAviso() {
  const { avisoId } = useLocalSearchParams<{ avisoId: string }>();
  const router = useRouter();
  const { avisos, lerAviso } = useDados();
  const a = avisos.find((x) => x.id === avisoId);
  useEffect(() => {
    if (a) lerAviso(a.id);
  }, [a, lerAviso]);
  if (!a)
    return (
      <Tela titulo="Aviso não encontrado" voltar="Avisos" aoVoltar={() => router.back()}>
        <T>Este aviso não existe mais.</T>
      </Tela>
    );
  return (
    <Tela titulo="Aviso" voltar="Avisos" aoVoltar={() => router.back()}>
      <T v="legenda">{a.em}</T>
      <T v="bloco">{a.titulo}</T>
      <T v="corpo">{a.texto}</T>
      {a.destino ? (
        <Botao
          variante="primario"
          rotulo={a.destino.rotulo}
          onPress={() => router.push(a.destino?.href as never)}
        />
      ) : a.tipo === "auditoria" ? (
        <Aviso tom="info" titulo="O relatório fica na web">
          No app você vê o resumo. Os documentos, as divergências e a exportação ficam na web.
        </Aviso>
      ) : null}
    </Tela>
  );
}
