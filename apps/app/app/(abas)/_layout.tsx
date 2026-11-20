import { Tabs } from "expo-router";
import { View } from "react-native";
import {
  IconeAvisos,
  IconeConta,
  IconeEmpresas,
  IconeSimulacao,
  IconeTabelas,
} from "../../componentes/icones";
import { useCores, useMargens, usePlataforma } from "../../componentes/tema";
import { useDados } from "../../dados/estado";

// Navegação do app: cinco abas, nomes de seções e não de ações (HIG e Material 3). O gesto e o botão de
// voltar do sistema ficam com o `Stack` de cada aba. No aparelho a barra é a do sistema (UITabBar no
// iOS, NavigationBar do Material no Android); aqui o `Tabs` do expo-router a desenha igual no navegador.
export default function Abas() {
  const c = useCores();
  const p = usePlataforma();
  const m = useMargens();
  const { avisos } = useDados();
  const naoLidos = avisos.filter((a) => !a.lido).length;
  const icone =
    (Icone: typeof IconeEmpresas) =>
    ({ focused }: { focused: boolean }) => (
      // O Material marca a aba ativa com um indicador atrás do ícone.
      <View
        className={p === "android" && focused ? "rounded-pleno bg-realce px-5 py-1" : "px-5 py-1"}
      >
        <Icone tamanho={24} cor={focused ? c.tinta : c.grafite} />
      </View>
    );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.tinta,
        tabBarInactiveTintColor: c.grafite,
        tabBarStyle: {
          backgroundColor: c.papel,
          borderTopColor: c.divisor,
          height: 56 + m.bottom,
          paddingBottom: m.bottom,
        },
        tabBarLabelStyle: { fontFamily: "AtkinsonHyperlegibleNext-Medium", fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="empresas"
        options={{ title: "Empresas", tabBarIcon: icone(IconeEmpresas) }}
      />
      <Tabs.Screen
        name="simulacao"
        options={{ title: "Simulação", tabBarIcon: icone(IconeSimulacao) }}
      />
      <Tabs.Screen name="tabelas" options={{ title: "Tabelas", tabBarIcon: icone(IconeTabelas) }} />
      <Tabs.Screen
        name="avisos"
        options={{
          title: "Avisos",
          tabBarIcon: icone(IconeAvisos),
          tabBarBadge: naoLidos || undefined,
          tabBarBadgeStyle: { backgroundColor: c.realce, color: c.tinta },
        }}
      />
      <Tabs.Screen name="conta" options={{ title: "Conta", tabBarIcon: icone(IconeConta) }} />
    </Tabs>
  );
}
