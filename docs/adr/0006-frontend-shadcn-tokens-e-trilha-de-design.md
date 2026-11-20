# Frontend com Tailwind + shadcn/ui, tokens compartilhados e trilha de design aprovada por humano

O web usa Tailwind v4 com componentes shadcn/ui (Radix) copiados para o nosso código; o app usa NativeWind com react-native-reusables. Cores, tipografia, espaçamento, raios, sombras e movimento vivem num pacote `ui-tokens` que alimenta os dois, com tema claro e escuro desde o início. Componentes são catalogados no Ladle. Escolhemos componentes no próprio código, em vez de uma biblioteca fechada como Mantine, para que a identidade visual seja nossa e não a de um template.

Nenhuma tela é construída antes de passar pela trilha de design: pesquisa → `PRODUCT.md` → direções de identidade → `DESIGN.md` e tokens → arquitetura de informação e fluxos → componentes base → protótipos de telas. Cada etapa é construída por uma skill e revisada pela outra (Impeccable constrói produto, tokens e app; Hallmark constrói landing, preços e Simulador público; cada uma audita o que a outra fez) e só avança com a aprovação do Douglas. A marca é criada pelo agente `designer`.

## Considered Options

- **Mantine**: muitos componentes prontos, mas visual difícil de tirar do padrão.
- **Tamagui**: um código para web e app, mas ecossistema menor.
- **Storybook**: mais recursos; trocado pelo Ladle por ser mais leve.

## Atualização (20/11/2026, #19)

O protótipo do app (`apps/app`, PR #101) usa NativeWind com primitivos do React Native (`Pressable`, `Switch`, `TextInput`, `FlatList`) e **não** adotou o `react-native-reusables`. Desvio aceito por ora: nenhuma tela do protótipo precisa de Dialog, Select ou Tabs que justifique o `@rn-primitives`. Reavaliar quando a construção do app trouxer esses componentes; os tokens (`ui-tokens`) seguem alimentando web e app como decidido. O app é uma superfície `adaptive` (HIG e Material 3) do produto `web`; ver `docs/design/app-onda4.md`.
