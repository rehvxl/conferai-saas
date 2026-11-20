import { cores } from "./cores";
import { achatar } from "./css";
import { densidade, espaco, movimento, raios, sombras } from "./escalas";
import { tamanhos } from "./tipografia";

// Formato para o NativeWind (app, onda 4), ainda não exercitado num app real.
//   tailwind.config:  theme: { extend: nativewind.tailwind }
//   raiz do app:      <View style={vars(nativewind.vars[esquema])}>  (vars vem de "nativewind")
// As cores viram variáveis que trocam com o tema, como no web; medidas vão em px, sem rem.
export const nativewind = {
  tailwind: {
    colors: Object.fromEntries(achatar(cores.claro).map(([k]) => [k, `var(--cor-${k})`])),
    spacing: Object.fromEntries(Object.entries(espaco).map(([k, v]) => [k, `${v}px`])),
    borderRadius: Object.fromEntries(Object.entries(raios).map(([k, v]) => [k, `${v}px`])),
    fontSize: Object.fromEntries(Object.entries(tamanhos).map(([k, v]) => [k, `${v * 16}px`])),
    boxShadow: { popover: "var(--sombra-popover)", dialogo: "var(--sombra-dialogo)" },
    // shortcut: nomes das famílias carregadas no app ainda não existem; definir na onda 4 com expo-font.
    fontFamily: { titulo: ["Literata"], ui: ["AtkinsonHyperlegibleNext"], mono: ["JetBrainsMono"] },
  },
  vars: {
    claro: Object.fromEntries([
      ...achatar(cores.claro, "--cor"),
      ...achatar(sombras.claro, "--sombra"),
    ]),
    escuro: Object.fromEntries([
      ...achatar(cores.escuro, "--cor"),
      ...achatar(sombras.escuro, "--sombra"),
    ]),
  },
  movimento,
  densidade,
} as const;
