import { nativewind } from "@conferai/ui-tokens/nativewind";
// @ts-expect-error o preset do NativeWind é CommonJS (`export =`); o Tailwind carrega o config com jiti
import preset from "nativewind/preset";
import type { Config } from "tailwindcss";

// Os tokens vêm do pacote `ui-tokens`: nenhum valor visual solto no app (CODING_STANDARDS.md, Frontend).
export default {
  content: ["./app/**/*.{ts,tsx}", "./componentes/**/*.{ts,tsx}"],
  presets: [preset],
  darkMode: "class",
  // O pacote exporta `as const` (somente leitura); o Tailwind pede tipos mutáveis.
  theme: { extend: nativewind.tailwind as unknown as NonNullable<Config["theme"]> },
} satisfies Config;
