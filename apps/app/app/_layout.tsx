import "../global.css";
import {
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
} from "@expo-google-fonts/atkinson-hyperlegible-next";
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from "@expo-google-fonts/jetbrains-mono";
import { Literata_600SemiBold } from "@expo-google-fonts/literata";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RaizDoTema, useEsquema } from "../componentes/tema";
import { ProvedorDeDados } from "../dados/estado";

SplashScreen.preventAutoHideAsync();

const Barra = () => <StatusBar style={useEsquema() === "escuro" ? "light" : "dark"} />;

export default function Raiz() {
  // Os nomes são os de `nativewind.tailwind.fontFamily` em `@conferai/ui-tokens`: no nativo cada peso é
  // uma família.
  const [prontas] = useFonts({
    Literata: Literata_600SemiBold,
    AtkinsonHyperlegibleNext: AtkinsonHyperlegibleNext_400Regular,
    "AtkinsonHyperlegibleNext-Medium": AtkinsonHyperlegibleNext_500Medium,
    "AtkinsonHyperlegibleNext-SemiBold": AtkinsonHyperlegibleNext_600SemiBold,
    JetBrainsMono: JetBrainsMono_400Regular,
    "JetBrainsMono-Medium": JetBrainsMono_500Medium,
  });
  useEffect(() => {
    if (prontas) SplashScreen.hideAsync();
  }, [prontas]);
  if (!prontas) return null;
  return (
    <SafeAreaProvider>
      <ProvedorDeDados>
        <RaizDoTema>
          <Barra />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}
          />
        </RaizDoTema>
      </ProvedorDeDados>
    </SafeAreaProvider>
  );
}
