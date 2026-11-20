# App iOS e Android, telas M1 a M9 (issue #19)

Etapa "protótipos de telas" da trilha do ADR 0006 para o app, e a decisão Q1 da arquitetura de informação ("o app é detalhado só na #19"). É um app Expo mínimo em `apps/app`, com **telas navegáveis, tokens via NativeWind e dados ilustrativos tipados**, sem backend. Roda no navegador (Expo web) para verificação e no aparelho com `expo start`. A revisão cruzada está em `revisao-cruzada-prototipos-onda4-app.md`; as telas web da onda 4 estão em `prototipos-onda4.md` (outro PR).

Para ver: `pnpm --filter @conferai/app dev` e abrir `http://localhost:8081`. No navegador, `?plataforma=android` na primeira URL desenha a versão Android (o padrão é a do iPhone) e `?simular=offline` abre o app sem internet. `pnpm --filter @conferai/app verificar` exporta, roda o axe, os fluxos e regrava as capturas em `docs/design/app-onda4/capturas/`.

## Decisão de plataforma

`PRODUCT.md` registrava só `web` e mandava reavaliar quando o app entrasse. Decisão (proposta, o Douglas pode reverter):

| | |
|---|---|
| **Plataforma do app** | `adaptive`: um produto, um código em Expo, que segue o idioma de cada sistema onde ele já tem regra. |
| **O que é do sistema** | Estrutura, navegação e interação: abas de baixo para 5 seções, pilha para hierarquia, folha para tarefa curta, voltar do sistema, área segura, controles nativos (Switch, teclado por tipo de campo). HIG no iPhone, Material 3 no Android. |
| **O que é do Conferai** | O que as plataformas deixam aberto: cor (papel e tinta), tipo (Literata, Atkinson, JetBrains Mono), forma (cantos em esquadro, plano, sem sombra) e conteúdo (bloco de rastreabilidade, estados com ícone e rótulo). Tudo vem de `@conferai/ui-tokens`. |
| **O produto continua `web`** | O trabalho está no painel. O app é uma segunda superfície no `PRODUCT.md`, modo Operate, restrita a consulta, decisão curta e Simulação. |
| **Fora do app** | Venda de Assinatura (99), cadastro, importação de planilha, lote, Auditoria completa, comparação de Versões, exportação. Cada uma remete à web em texto, sem botão nem link. |

Por que `adaptive` e não `ios`+`android` separados: a spec pede um app só, e as diferenças que importam (abas, cabeçalho, Apple) cabem em `usePlataforma()`. Por que não `web` com cara de web: "app que é site embrulhado" é o defeito que a HIG e o Material nomeiam.

## Telas

| Tela | Rota (`apps/app/app/`) | Histórias | O que traz |
|---|---|---|---|
| **M1** Entrar | `entrar` | 94, 98 | E-mail e senha, Google e, **só no iPhone**, Apple (o login nativo do iPhone; o Android não tem). Erros no campo. Texto: "O app é para quem já tem Conta e Plano", sem cadastro nem compra. |
| **M2** Empresas atendidas | `(abas)/empresas` | 95 | Lista virtualizada e busca por razão social ou CNPJ. Trocar de Empresa é abrir outra da lista (o app não tem paleta). |
| **M3** Empresa atendida | `empresas/[empresaId]` | 95 | Resumo, contagens por estado ("N sem Classificação, M sugeridas, das quais K a revisar"), atalho para os a revisar, Simulações recentes. Aviso de cobertura parcial do PGDAS-D na Empresa do Simples Nacional. |
| **M4** Itens | `empresas/[empresaId]/itens` | 95 | Filtros por estado com contagem (`a-revisar` é subconjunto de `sugerida`, D5), incluindo "Afetados por nova Versão". Selo de estado com origem. `?estado=` abre já filtrado (destino de notificação). |
| **M5** Item e Classificação | `.../itens/[itemId]` | 48, 49, 95, 96 | Estado, base legal com o trecho, Versão e confiança na primeira dobra; **Confirmar Classificação** fixo no rodapé, só no Item aberto; Corrigir (folha com os códigos alternativos), Reabrir e "Manter confirmada, revisada na Versão X". Confirmada mostra quem e quando. |
| **M6** Simulação | `(abas)/simulacao`, `simulacao/resultado` | 95, 100 | Item, valor, UF. **Calculada no aparelho** com a Versão baixada; funciona sem internet (banner "Sem internet" com a hora da última sincronização). Resultado: rastreabilidade, totais, memória de cálculo; Item só sugerido avisa (59). Offline, "salvar" espera a conexão. |
| **M7** Tabelas | `(abas)/tabelas`, `tabelas/[codigo]` | 95 | NCM, NBS, CST e cClassTrib na Versão vigente, com busca e detalhe com base legal. Funciona sem internet. Histórico e comparação de Versões ficam na web. |
| **M8** Avisos | `(abas)/avisos`, `avisos/[avisoId]` | 97 | Destino de toda notificação: nova Versão afetando Itens, lote concluído, Auditoria concluída (só resumo e "o relatório fica na web", suposição 8) e limite do Plano. "Não lido" em texto. Notificações desligadas: texto e botão para ativar. |
| **M9** Conta e Plano | `(abas)/conta` | 98, 99 | Somente leitura: e-mail, Plano, uso do mês, aparência (Sistema, Claro, Escuro), notificações, Sair. **Nenhum preço, compra, mudança de Plano, botão ou link para isso.** |

## Navegação

- **Cinco abas** (Empresas, Simulação, Tabelas, Avisos, Conta): nomes de seções, não de ações (HIG e Material). Cada aba tem a sua pilha; o gesto e o botão de voltar do sistema ficam com ela. Aviso não lido aparece como emblema na aba.
- **iPhone**: título grande nas telas de topo e em linha nas de detalhe, voltar com o nome da tela anterior. **Android**: barra superior com título à esquerda e seta de voltar, indicador de aba ativa atrás do ícone (Material 3).
- **Confirmar só no Item aberto** (D9 e Q7): a lista não tem botão de confirmar nem confirmação em lote; o botão está no rodapé da tela do Item, com a base legal e a Versão acima.
- **Tarefa curta em folha** (Corrigir). No aparelho, `presentation: "formSheet"` do expo-router traz o gesto de arrastar para fechar do sistema; no protótipo é uma camada sobre a tela, com Cancelar.

## Simulação sem internet (100)

O motor é o pacote `motor` (TypeScript puro, ADR 0001), embarcado, com as tabelas da última Versão baixada. O protótipo mostra a forma: a Simulação diz "Calculada neste aparelho, tabelas baixadas em 20/11/2026", a Versão fica no bloco de rastreabilidade e o resultado sem internet não é salvo na Conta até haver conexão. As contas do protótipo (`dados/simulacao.ts`) são inteiras em pontos-base, com HALF_EVEN, só para mostrar o resultado; **o app real chama o `motor`**, não esse arquivo. Quanto espaço as tabelas ocupam e como se baixam novas Versões é pendência de engenharia.

## Tokens e NativeWind

- `tailwind.config.ts` usa `nativewind.tailwind` de `@conferai/ui-tokens/nativewind`; a raiz aplica `vars(nativewind.vars[esquema])`, então as classes (`bg-papel`, `text-tinta`, `bg-estado-sugerida-fundo`) trocam com o tema. Nenhuma cor, fonte, raio ou medida solta nas telas (conferido por busca).
- Os nomes das famílias de fonte, que o pacote deixava por fazer, agora existem, **um por peso** porque no nativo cada peso é uma família: `Literata`, `AtkinsonHyperlegibleNext`, `AtkinsonHyperlegibleNext-Medium` e `-SemiBold`, `JetBrainsMono` e `-Medium`. Registrados com `expo-font` a partir de `@expo-google-fonts` (SIL OFL). O pacote `ui-tokens` ganhou os nomes; o teste dele segue verde.
- Tema escuro segue o sistema e pode ser forçado em Conta. NativeWind 4 usa Tailwind 3; o web usa Tailwind 4. Os dois convivem porque cada app resolve a sua versão; o NativeWind 5, com Tailwind 4, está em pré-lançamento e fica para depois.
- `react-native-reusables` (ADR 0006) **não entrou**: o protótipo usa só primitivos do React Native (`Pressable`, `Switch`, `TextInput`, `FlatList`) em `componentes/ui.tsx`. O reusables traz `@rn-primitives` e vale quando houver Dialog, Select ou Tabs que justifiquem. É decisão a confirmar.

## Como ligar o backend

Igual ao web (`prototipos-onda1.md`): as telas leem dados por `dados/estado.tsx` (estado do aparelho) e `dados/ilustrativo.ts`. Na integração, `dados/tipos.ts` vira `z.infer` dos contratos, cada ação (`confirmar`, `reabrir`, `corrigir`, `manterConfirmada`, `lerAviso`) vira uma chamada ao cliente tipado gerado, e `ilustrativo.ts` e `?simular=` saem. O login (M1) passa a usar o fluxo da Conta (e-mail, Google e Apple); o token fica no armazenamento seguro do sistema. As notificações usam o serviço de push do Expo ou o nativo, com a rota do aviso (`/avisos/:id`) como destino.

## Pendências

1. **Regras das lojas** sobre o que um app pode dizer de uma Assinatura vendida fora dele (App Store, diretrizes de múltiplas plataformas; Google Play, política de pagamentos). O protótipo diz só "o app é para quem já tem Conta e Plano" e não tem link. **Precisa de revisão antes de publicar.**
2. **Exclusão de Conta no app**: o app não cria Conta, então a regra da App Store de exclusão no próprio app, em princípio, não se aplica; confirmar na revisão da loja.
3. **Sincronização**: o que o aparelho guarda (Empresas, Itens, tabelas), por quanto tempo, e como a Simulação feita sem internet chega à Conta. O protótipo mostra o resultado e o aviso, não o protocolo.
4. **Ícones de sistema**: o protótipo desenha os ícones em SVG (os mesmos do web); no aparelho trocam por SF Symbols e Material Symbols.
5. **iPad e tablets Android**: o protótipo é só de celular (conteúdo limitado a 36 rem de largura); a adaptação a tela grande (barra lateral no iPad, rail no Android) não foi desenhada.
6. **Corrigir o código no celular** mostra só alternativas já conhecidas; escolher livremente qualquer cClassTrib fica na web.
7. **Dados ilustrativos**: nenhuma Empresa, Item, código, norma, alíquota, valor ou aviso é real e nada foi conferido contra a Receita.

## O que não foi verificado

- **Simulador do iOS e emulador do Android**: nenhum foi usado. As capturas vêm do **Expo web em Chromium**, em 390 por 844 (iPhone) e 412 por 915 (Android), com área segura simulada. A HIG e o Material pedem capturas do simulador e do emulador; elas dependem de rodar `expo start` com Xcode e Android Studio e ficam para quem aprovar o desenho.
- Tipo dinâmico e escala de fonte do Android, gestos (voltar por borda, voltar preditivo), teclado e IME, desempenho de lista e leitor de tela (VoiceOver, TalkBack): não testados. O axe vale para o DOM do React Native Web, não para a árvore de acessibilidade nativa.
