# Protótipos da onda 4, web (issue #19)

Etapa "protótipos de telas" da trilha do ADR 0006, para as telas web da onda 4: chaves de API e consumo, documentação e sandbox da API, Classificação em lote e Simples Nacional. Mesmo padrão da onda 1 (`prototipos-onda1.md`): **rotas reais** do `apps/web`, componentes base e tokens, dados fictícios e tipados, nenhum backend. As telas do app iOS/Android são o outro PR da #19 (`apps/app`, `docs/design/app-onda4.md`). A revisão cruzada está em `revisao-cruzada-prototipos-onda4.md`.

Para navegar: `pnpm --filter @conferai/web dev` e abrir `/prototipos`, que lista as telas da onda 4 junto com as da onda 1; `?simular=` mostra cada estado.

## Telas

| Tela | Rotas | Estados (`?simular=`) |
|---|---|---|
| **C6** Chaves de API e consumo | `/conta/chaves-api` | `vazio`, `sem-plano`, `limite`, `carregando`, `erro` |
| **P7** Documentação da API, modo Read | `/desenvolvedores` (visão geral), `/desenvolvedores/referencia` | |
| **P8** Sandbox | `/desenvolvedores/sandbox` (`?aba=casos`, `gerar`, `verificar`) | `sem-chave`, `carregando`, `erro`, `xml-conforme`, `xml-divergente`, `xml-invalido` |
| **L1** Classificação em lote | `/empresas/:empresaId/itens/lotes/novo` (início), `.../lotes/:loteId` (acompanhamento e resumo) | início: `folga`, `carregando`, `erro`; lote: `carregando`, `erro`; os quatro lotes de exemplo mostram andamento (`l_8c4n6`), concluído (`l_5m2q8`), concluído com falhas (`l_2h7r3`) e interrompido pelo limite (`l_9d1k5`) |
| **T7** Simples Nacional | `/tabelas/simples-nacional` (`?em=`, `?q=`, `?anexo=`, `?classificacao=`) | Ligada à API (#54): Atividades da Receita por data, Classificação na data e Simulação com o aviso do PGDAS-D; estados reais de erro e de vazio |

Entradas nas telas existentes: "Chaves de API" no menu Conta (e no menu compacto), um link para o Simples Nacional na consulta de tabelas (T1) e um link "Classifique em lote" na importação de planilha (I4). P7 não tem entrada na navegação pública: onde ela entra (cabeçalho ou rodapé) é decisão pendente.

## Decisões de desenho

Propostas deste protótipo, reversíveis pelo Douglas. As que contrariam o `DESIGN.md` estão na revisão cruzada.

1. **A chave inteira aparece uma única vez**, no aviso de criação, com "Copiar chave"; depois só o começo (`cf_live_7Hq2…`) fica na lista. Chave perdida se substitui por outra. A chave de exemplo da tela diz que não é uma chave (história 81).
2. **Ambiente por chave**: sandbox ou produção, dito em texto na lista e no formulário. O sandbox só aceita chaves de sandbox (85).
3. **Revogar é confirmação inline com o nome da chave** (7.5 da arquitetura de informação), com o foco levado ao bloco que aparece; o texto diz o efeito (erro 401 na requisição seguinte) e que não há como desfazer.
4. **Quem não tem o Plano de API vê a explicação, não uma tela vazia** (D8): o que o Plano traz, o link para a documentação (aberta) e para o Plano. Não há botão de compra: o preço do Plano de API (história 89) e os limites são indefinidos, e a tela diz isso.
5. **Cabeçalhos da API**: consumo em `RateLimit-Limit`, `RateLimit-Remaining` e `RateLimit-Reset` (nomes do rascunho de padrão da IETF) e a Versão das tabelas em `Conferai-Versao-Tabelas`, que também **fixa** a Versão quando vem na requisição (86, 87, 88). Nomes e formato são proposta: o OpenAPI gerado dos contratos Zod os fixa (CODING_STANDARDS.md, Contratos). Ao estourar o limite: 429 com o erro `LimiteDoPlanoAtingido` (RFC 9457) e `Retry-After`.
6. **A API devolve só Classificação sugerida.** A documentação diz que confirmar é ato do profissional, no painel ou no app (princípio 2).
7. **Documentação em modo Read com valores de preenchimento**: `T-0000`, `000000`, `0.00`, `AAAA-MM-DD`, legenda "Exemplo da forma, com valores de preenchimento." em cada bloco e um endereço marcador (`api.exemplo.invalid`). É página pública e o motor ainda não gera exemplo (C4 da #13). Blocos de código rolam dentro de região focável por teclado; o índice "Nesta página" fica ao lado só a partir de 1024 px.
8. **Sandbox em três ferramentas** (`?aba=`): casos de referência (o que a integração precisa reproduzir, com a base legal e a Versão ao executar), gerar grupos XML (84) e verificar XML (85). A verificação é em duas camadas: **estrutura (XSD) primeiro**; se inválida, os valores aparecem como "não conferidos" e o texto diz isso, nunca como conformes (princípio 4). Divergência de valor mostra esperado e encontrado e usa o ícone de divergente.
9. **Lote**: o resultado é uma tela com URL própria e persiste. Toda Classificação do lote fica **sugerida**, com "N sugeridas, das quais M a revisar" (D5) e **Confirmados: 0** dito na tela; o primário é revisar os "a revisar", em I1, filtrados; o aviso de responsabilidade (54) aparece. Falhas têm tabela e "Repetir só as N falhas". Cancelar mantém o que já foi classificado como sugerido.
10. **Lote e limite do Plano**: o consumo conta por Classificação concluída (suposição 10 da arquitetura de informação). O Pro tem 1.000 por mês, e com 812 usadas o lote de 1.240 Itens do exemplo **não cabe**: o início avisa antes ("restam 188") e o lote para ao atingir o limite, dizendo quantos Itens ficaram sem Classificação. Se o lote deve ter limite próprio é uma pendência (abaixo).
11. **Simples Nacional**: o aviso "Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta" é a primeira coisa depois do título, antes de qualquer número, e a Simulação de exemplo mostra **"Não coberto"** e **"Não calculado"** no lugar do valor do PGDAS-D e do devido no Simples Nacional, com ícone de aviso (princípio 4). Consulta por data resolve para a Versão, como em T2 (D4); o Gratuito consulta só a vigente, como nas demais tabelas (#16).

## O que mudou em arquivos compartilhados

Só o necessário, para as ondas 2 e 3 em paralelo não colidirem:

- Novos, só da onda 4: `dominio/tipos-onda4.ts`, `dominio/ilustrativo/onda4.ts`, `dominio/fonte-onda4.ts`, `prototipo/rotas-onda4.ts` e `componentes/telas/{chaves-api,desenvolvedores,sandbox,lote,simples-nacional}.tsx`.
- `prototipo/rotas.ts`: importa e concatena `telasOnda4` e ganha o grupo "Desenvolvedores".
- `componentes/painel/painel-shell.tsx`: item "Chaves de API" nos menus Conta e compacto. `componentes/telas/tabelas.tsx` e `app/(painel)/.../itens/importar/page.tsx`: um link cada.
- `componentes/ui/regiao-rolavel.tsx`: `relative`. O texto só para leitor de tela (`sr-only`, posição absoluta) dentro de uma tabela que rola escapava do `overflow` e esticava a página na horizontal (achado do Hallmark, #5 da revisão); vale para toda tabela.
- `scripts/visual-prototipos-docker.sh`: roda todo `*visual.spec.ts`, não só o da onda 1.

## Como ligar o backend

Igual à onda 1 (`prototipos-onda1.md`, "Como ligar o backend sem refazer a interface"): as telas só leem dados por `dominio/fonte-onda4.ts`, que hoje devolve `ilustrativo/onda4.ts`. Na integração cada função chama o cliente tipado, `tipos-onda4.ts` vira `z.infer` dos contratos e `ilustrativo/onda4.ts` sai. Particularidades:

- **Chave de API**: criar, listar e revogar viram casos de uso do módulo `contas` (ou `chavesApi`, a decidir); o segredo é guardado só como hash e devolvido uma vez. A tela nunca loga a chave (CODING_STANDARDS.md, Observabilidade).
- **Lote**: o estado `em-andamento` vira consulta ao job no worker (Postgres como fila, ADR 0003); `l_*` são ids opacos. Lote de outra Conta responde 404 (testado).
- **Documentação (P7)**: passa a ser gerada do OpenAPI; os blocos de código e a tabela de endpoints saem do documento gerado.
- **Sandbox (P8)**: os casos de referência e a verificação de XML são endpoints do ambiente de sandbox; "Só do protótipo: preencher com um exemplo" sai.

## Verificação

`pnpm --filter @conferai/web prototipos:testar`: o manifesto `rotas-onda4.ts` entra no axe (todo estado, claro e escuro, a 1280 px; toda tela a 390 px; nada passa da borda da janela), `prototipos.onda4.teclado.spec.ts` cobre criar e revogar chave, casos do sandbox, verificação de XML, cancelar lote, lote perto do limite, lote inexistente (404) e a ordem do aviso do Simples Nacional, e `prototipos.onda4.visual.spec.ts` guarda cinco telas nos dois temas e três a 390 px (imagens de Linux, `pnpm --filter @conferai/web prototipos:visual atualizar`).

## Pendências

1. **Preço e limites do Plano de API** (história 89): indefinidos. Os números da tela (50.000 requisições por mês, 60 por minuto) são de protótipo e a tela diz isso.
2. **Limite do lote**: se o lote conta nas 1.000 Classificações do Pro (como o protótipo supõe) ou tem limite próprio. Um lote de "milhares de Itens" (90) não cabe no Pro; é decisão do Douglas. O "custo menor" da história 90 é do dono do produto (execução em lote), não aparece na tela.
3. **Prazo do lote**: o protótipo não promete quanto o lote leva, só que o resultado não é imediato.
4. **Endereços da API** (produção e sandbox) e o leiaute dos grupos XML: marcadores e leiaute de protótipo, não conferido contra a nota técnica.
5. **Entrada para P7 na navegação pública** e se o sandbox consome o limite do Plano de API (o protótipo não diz).
6. **Alíquota efetiva do PGDAS-D**: continua não coberta; o aviso fica até o motor cobri-la.
7. **Dados ilustrativos**: nenhuma chave, CNAE, anexo, Classificação, valor ou lote é real e nada foi conferido contra a Receita; "9901-0/01" e "900011" são códigos inventados.
