# Protótipos das telas da onda 1

Issue #15, etapa "protótipos de telas" da trilha do ADR 0006. São **rotas reais** do `apps/web`, construídas com os componentes base (`apps/web/componentes/ui`) e os tokens, com dados fictícios e tipados. Nenhum backend. Estrutura de informação, rotas, atalhos e padrões vêm de `arquitetura-informacao.md`; a forma, do `DESIGN.md`. A revisão cruzada e as decisões estão em `revisao-cruzada-prototipos-onda1.md`.

Entregue em três PRs por grupo de telas: acesso e Conta e Plano (com a base: dados, painel e componentes), Empresas atendidas e Itens, e Simulação, tabelas, avisos e administração.

Para navegar: `pnpm --filter @conferai/web dev` e abrir `/prototipos`, o índice com toda tela e o estado de região de cada uma (`?simular=carregando`, `vazio`, `erro`, `limite`, `desatualizadas`, e os próprios de cada tela, como `pagamento-pendente` em Plano e uso).

## Telas

| Grupo | Telas | Rotas |
|---|---|---|
| Acesso | A1 a A6 | `/cadastro`, `/cadastro/termos`, `/confirmar-email`, `/entrar`, `/recuperar-senha`, `/redefinir-senha?token=` |
| Empresas atendidas | E1 a E4 | `/empresas`, `/empresas/nova`, `/empresas/:empresaId`, `/empresas/:empresaId/dados` |
| Itens e Classificação | I1 a I6 | `/empresas/:empresaId/itens` (lista com painel, `?item=`), `.../itens/:itemId`, `.../itens/novo`, `.../itens/importar`, `.../itens/importar/:importacaoId`, `/classificacao` |
| Simulação | S1 a S5 | `.../simulacoes`, `.../simulacoes/nova`, `/simulacao`, `.../simulacoes/:simulacaoId` (`?visao=memoria`), `.../simulacoes/:simulacaoId/comparar` |
| Tabelas e Versões | T1 a T6 | `/tabelas`, `/tabelas/:tabela` (`?versao=`, `?em=`), `/tabelas/:tabela/:codigo`, `/tabelas/versoes`, `/tabelas/versoes/comparar?de=&para=`, `/tabelas/versoes/:versaoId/impacto` |
| Avisos | N1 | `/avisos` |
| Conta e Plano | C1 a C5 | `/conta`, `/conta/plano`, `/conta/dados`, `/conta/dados/excluir`, `/conta/preferencias` |
| Administração | AD1, AD2 | `/admin/contas`, `/admin/uso` (só o dono; outra Conta vê "não encontrado") |

Fora do que esta etapa desenhou, por decisão da própria arquitetura de informação: **T7** (Simples Nacional, onda 4), as abas Transição (onda 2) e Auditorias (onda 3, com a marca Pro do D8), C6 (chaves de API, onda 4), AD3 (sincronização, reservada) e o P6. `/termos` e `/privacidade` existem só como marcador: o texto é redigido pelo projeto e passa por revisão jurídica, e não se inventa aqui.

## Acesso e Conta ligados à API (#20 e #21)

As telas A1 a A6 e C1 deixaram de ser protótipo: falam com `/contas/*` (cliente em `dominio/contas.ts`, tipos dos contratos) e não têm mais `?simular=`. O painel exige sessão (`proxy.ts` e a guarda `exigirContaDoPainel`). Diferenças em relação ao desenho aprovado, por exigência do backend:

- **A1** ganhou o campo **Nome** (a Conta tem nome). O estado "Google sem e-mail verificado" mudou de lugar: o retorno do Google cai sempre em **A4** (`/entrar?error=<código>`).
- **A3** confirma ao abrir o link do e-mail (`?token=`); a confirmação já inicia a sessão, então "E-mail confirmado" oferece "Abrir o painel" em vez de "Entrar". Sem e-mail guardado na aba, o reenvio pergunta o e-mail.
- **A2** mostra o e-mail real do Google e grava o aceite; "Cancelar" encerra a sessão.
- **C1**: a seção "Identificação nos PDFs" (nome do escritório e CRC) saiu até a exportação em PDF existir, porque ainda não há onde guardar. Entram o nome, o e-mail e as formas de entrar (senha, Google).
- O botão do Google só aparece quando a API tem as credenciais.

Os estados de A3, A4 e A6 que a URL determina (`?token=`, `?error=`) estão no manifesto; os que vêm da resposta da API (credenciais erradas, e-mail não confirmado, e-mail de recuperação enviado) são conferidos em `prototipos.acesso.spec.ts`, contra a API falsa (`testes/api-falsa.mjs`).

## Como ligar o backend sem refazer a interface

1. **Uma porta de dados.** As telas só leem dados por `apps/web/dominio/fonte.ts` (funções assíncronas: `listarEmpresas`, `listarItens`, `obterSimulacao`, `consultarTabela`...). Hoje ela lê `dominio/fixtures.ts` (que reexporta `dominio/ilustrativo/`), marcado "dados ilustrativos". No ticket de integração cada função passa a chamar o cliente tipado gerado dos contratos Zod, com a mesma assinatura, e `fixtures.ts` e `ilustrativo/` saem.
2. **Tipos de domínio.** `dominio/tipos.ts` descreve o que as telas consomem (termos do `GLOSSARY.md`; dinheiro e alíquota em texto decimal, nunca `number`). Na integração viram `z.infer` dos esquemas de `@conferai/contratos`.
3. **Páginas finas, telas de cliente.** Cada `page.tsx` lê `params` e `searchParams`, chama a `fonte` e entrega dados serializáveis a um componente `"use client"` em `componentes/telas/`. Estado na URL (filtro, busca, ordenação, página, `?item=`, `?versao=`) é a fonte do que a página pede; a busca com pausa e o histórico (`push` ao abrir o painel, `replace` ao filtrar) já seguem a regra 5.1.
4. **Regra da Classificação.** `dominio/transicoes.ts` (confirmar, reabrir, corrigir, manter confirmada, sugerir) é a regra que o módulo `classificacao` vai ter; hoje roda no navegador, com teste unitário. Na integração cada transição vira uma chamada de caso de uso e a tela recarrega.
   **Primeira integração (issue #25):** C2 (`/conta/plano`) e AD1 (`/admin/contas`) já leem a API quando `API_URL` está definida, por `dominio/fonte-api.ts` (só servidor, com o cookie de sessão; as escritas de AD1 são Server Actions). Sem `API_URL` os mesmos componentes seguem com os dados ilustrativos e `?simular=`. É o desenho a repetir nas outras telas.
5. **O que sai na integração:** a pasta `prototipo/` (`?simular=`, `ControlesPrototipo`, índice `/prototipos`), `dominio/fixtures.ts` com `dominio/ilustrativo/` e os `setTimeout` que fazem as vezes da IA, do worker e do motor. Os estados de região viram `loading.tsx`, `error.tsx`, resultado vazio e o Plano da Conta; os componentes `RegiaoComEstados`, `AvisoLimitePlano` e `AvisoTabelasDesatualizadas` ficam.
6. **Preferências** (C5) guardam no navegador e aplicam o tema no `html` e a densidade no painel; na integração a escolha fica na Conta e vem no primeiro render, sem piscar.

## Telas ligadas à API (#22)

T1 a T4 (`/tabelas`, `/tabelas/:tabela`, `/tabelas/:tabela/:codigo`, `/tabelas/versoes`) já leem a API real, pelo cliente tipado `apps/web/dominio/api.ts` (cada resposta é validada pelo esquema Zod de `@conferai/contratos`) e pela camada `dominio/tabelas.ts`, que devolve o formato que as telas já consumiam. Sem `?simular=` nem `ControlesPrototipo`: carregando é `app/(painel)/tabelas/loading.tsx`, erro é a API não responder (ou responder fora do contrato), vazio é o resultado vazio, e "possivelmente desatualizadas" vem da idade da Versão vigente (`DIAS_ATE_DESATUALIZADA`, critério provisório até haver sincronização). Estado na URL: `q`, `pagina`, `versao`, `em` (a data resolve para a Versão e vira `versao`, D4). O endereço da API é `API_URL` (padrão `http://localhost:3001`), lido só no servidor do Next.

Ainda ilustrativo, e dito na tela: as tabelas Alíquotas e Fundamentação legal (sem API), T6 (impacto nos Itens confirmados, depende dos Itens) e o estado "Plano Gratuito" (depende da sessão, #20). A comparação entre Versões (T5), a consulta por data e o histórico "Versões em que este código muda" estão ligados à API desde a #24. O CST lista os códigos mas não tem detalhe: o código se repete com vigências diferentes e a API não tem rota de detalhe.

Estas telas saem dos testes de protótipo (`comApi` em `prototipo/rotas.ts`, que rodam sem backend) e têm o e2e `pnpm --filter @conferai/web e2e` (Playwright contra a API real, Postgres de teste e carga inicial; exige Docker ou `E2E_DATABASE_URL`, e o banco oficial do oráculo).

## Componentes novos em `componentes/ui` (com história no Ladle, grupo "Painel")

`MenuSuspenso`, `NavegacaoAbas` (abas que são rotas), `FiltroEstados`, `Paginacao`, `CabecalhoPagina`, `FaixaTarefa`, `CampoArquivo`, `AreaTexto` (em `campo.tsx`), `Definicoes`, `MedidorUso`, `HistoricoEventos`, `SeloMudanca`, `DialogoAtalhos`. Mudanças em componentes existentes: `BlocoRastreabilidade` aceita `extras` e dispensa base legal, origem e estado quando o resultado tem vários Itens (Simulação); `Tabela` fixa a primeira coluna no celular e só gruda o cabeçalho quando a região rola; `Botao asChild` deixou de quebrar com o ícone de carregando; módulos com estado ganharam `"use client"`.

Composições de tela (não são base): `componentes/painel/` (barra superior, paleta, atalhos, preferências, regiões com estados), `componentes/itens/painel-do-item.tsx` e `componentes/telas/`.

## Verificação

- `pnpm --filter @conferai/web prototipos:testar`: `next build` e Playwright (`playwright.prototipos.config.ts`). O manifesto `prototipo/rotas.ts` é a lista de telas e estados; tela nova entra lá e passa a ser conferida.
- **axe** (WCAG 2.0, 2.1 e 2.2, A e AA) em toda tela e estado, claro e escuro, a 1280 px, e em toda tela a 390 px; mais uma conferência por elemento de que nada passa da borda da janela no celular fora de região que rola.
- **Teclado** (`prototipos.teclado.spec.ts`): Ctrl/⌘ K e troca de Empresa na mesma seção sem CNPJ na URL, `?`, `g` e letra, Preferências desligando os atalhos, Enter e Esc no painel, `c` e `r` só no Item aberto, `j k x /`, Shift+C, Shift+E, desfazer da exclusão, limite do Plano, formulários.
- **Regressão visual** (`prototipos.visual.spec.ts`): nove telas nos dois temas a 1280 px e quatro a 390 px, em Linux. Imagens novas ou mudadas: `pnpm --filter @conferai/web prototipos:visual atualizar` (Docker) e revisar o diff no PR.
- `pnpm --filter @conferai/web test`: transições da Classificação e validade dos CNPJs de exemplo.

## Decisões visuais das telas do painel

Valem para as telas desta etapa e entram no `DESIGN.md` com a aprovação (o arquivo não foi tocado neste PR):

- **Densidade:** o painel e o acesso usam os 36 px padrão; só as páginas públicas usam a confortável, e o contêiner delas, não o `body`, a declara.
- **Tabela no celular:** a coluna que nomeia a linha fica fixa à esquerda e o resto rola dentro da região focável; o cabeçalho só gruda quando a região rola na vertical.
- **Dica de atalho:** aparece no texto do botão e some abaixo de 640 px; o atalho segue em `aria-keyshortcuts` e na lista (`?`).
- **Estados de região:** toda região com dados mostra carregando, vazio, vazio de filtro, erro, limite do Plano e tabelas possivelmente desatualizadas com os mesmos componentes (`EstadoRegiao`, `AvisoLimitePlano`, `AvisoTabelasDesatualizadas`).
- **Sem cartão, sem sombra:** nenhuma tela usa cartão; estrutura vem de filete, preenchimento e alinhamento, e os números e códigos ficam em mono tabular à direita.
