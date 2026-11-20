import { cores } from "@conferai/ui-tokens";
import { nativewind } from "@conferai/ui-tokens/nativewind";
import { useColorScheme, vars } from "nativewind";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Tema e plataforma. As cores vêm de `ui-tokens`: as variáveis CSS trocam com o tema (classes
// `bg-papel`, `text-tinta`) e `useCores` devolve os mesmos valores para o que não é classe (barra de
// abas, traço do SVG).
export type Plataforma = "ios" | "android";
const PlataformaCtx = createContext<Plataforma>("ios");

export const usePlataforma = () => useContext(PlataformaCtx);

export const useEsquema = () => {
  const { colorScheme } = useColorScheme();
  return colorScheme === "dark" ? "escuro" : "claro";
};

export const useCores = () => cores[useEsquema()];

// Só no navegador (verificação do protótipo): `?plataforma=android` na primeira URL desenha a versão
// Android e vale para toda a navegação; sem ele, a do iPhone. No aparelho vale `Platform.OS`.
const plataformaInicial = (): Plataforma =>
  Platform.OS === "web"
    ? new URLSearchParams(globalThis.location?.search).get("plataforma") === "android"
      ? "android"
      : "ios"
    : Platform.OS === "android"
      ? "android"
      : "ios";

export const RaizDoTema = ({ children }: { children: ReactNode }) => {
  const esquema = useEsquema();
  const { setColorScheme } = useColorScheme();
  const [p] = useState(plataformaInicial);
  // Com `darkMode: "class"` (preciso para a escolha em Conta) o NativeWind só segue o sistema se pedirmos.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda uma vez, na abertura
  useEffect(() => setColorScheme("system"), []);
  return (
    <PlataformaCtx.Provider value={p}>
      <View style={vars(nativewind.vars[esquema])} className="flex-1 bg-papel">
        {children}
      </View>
    </PlataformaCtx.Provider>
  );
};

// No navegador não há área segura; o protótipo reserva o espaço da barra de status e do indicador de
// início para o desenho não grudar na borda. No aparelho vêm do sistema.
export const useMargens = () => {
  const reais = useSafeAreaInsets();
  const p = usePlataforma();
  if (Platform.OS !== "web") return reais;
  return p === "ios"
    ? { top: 47, bottom: 34, left: 0, right: 0 }
    : { top: 32, bottom: 24, left: 0, right: 0 };
};
