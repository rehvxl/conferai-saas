# Padrões de desenvolvimento

Regras que valem para todo código do Conferai. Decisões de arquitetura e seus porquês ficam em `docs/adr/`; vocabulário do domínio em `GLOSSARY.md`; visão geral em `docs/arquitetura.md`. Quando uma regra daqui conflitar com um ADR, o ADR mais recente vence e esta página é corrigida no mesmo PR.

## Idioma

- Termos do domínio em **português sem acento**, exatamente como no `GLOSSARY.md`: `conta`, `plano`, `assinatura`, `empresaAtendida`, `item`, `classificacao`, `simulacao`, `auditoria`, `versaoTabelas`.
- Termos técnicos em **inglês**: `repository`, `handler`, `createdAt`, `findById`, `schema`.
- Misturar é esperado: `classificacaoRepository`, `confirmarClassificacao`, `simulacao.createdAt`.
- Não traduzir termos do glossário (nada de `classification`, `account`) nem usar os sinônimos listados em `_Avoid_`.
- Mensagens ao usuário, commits, PRs, issues e documentação em português do Brasil, com acentuação correta.

## Monorepo

- pnpm + Turborepo. Aplicações: `web` (Next.js), `api` (Hono sobre Node), `app` (Expo, onda 4). Pacotes: `contratos`, `motor`, e os que surgirem com dono claro.
- Um pacote só importa outro pela sua entrada pública (`exports` do `package.json`), nunca por caminho interno.
- O pacote `motor` é TypeScript puro: sem rede, banco, sistema de arquivos ou dependência de Node. Tabelas entram como parâmetro. Ver ADR 0001.
- TypeScript em `strict`. `any` só com comentário justificando; prefira `unknown` e validação.

## Organização da API

- Um **módulo por área do domínio**: `contas`, `planos`, `empresasAtendidas`, `catalogo`, `tabelas`, `classificacao`, `simulacao`, `auditoria` (e os das ondas seguintes).
- Cada módulo expõe uma **interface pública pequena** (seus casos de uso) e esconde rotas, consultas ao banco e regras.
- Um módulo **não lê nem escreve tabelas de outro**: chama a interface pública dele.
- Interfaces separadas (portas) **só para serviços externos**: IA (Anthropic), Stripe, fonte de CNPJ, endpoints da Receita, e-mail. O resto é código direto, sem camadas de cerimônia.
- Rotas são finas: validam entrada, chamam o caso de uso, devolvem a resposta.
- **Registro de módulos**: cada módulo descreve a si mesmo em `src/<módulo>/modulo.ts` (rotas, serviço, portas, esquema Zod de `ambiente`, jobs do worker) e entra em `src/modulos.ts` com uma linha, em ordem alfabética. O núcleo (`app.ts`, `main.ts`, `config.ts`, worker, harness) só percorre a lista: **não edite os arquivos centrais para acrescentar um módulo**. O que o módulo acrescenta aos tipos do núcleo ele declara no próprio `modulo.ts` (declaration merging); o fake de testes dele fica em `test/harness/modulos/<módulo>.ts`. Detalhes em `docs/arquitetura.md`.

## Contratos

- Entrada e saída de toda rota são esquemas **Zod** no pacote `contratos`, a fonte única da verdade.
- Rotas declaradas com `@hono/zod-openapi`; o OpenAPI é gerado, nunca escrito à mão.
- `web` e `app` consomem a API por um cliente tipado gerado desses contratos.
- Toda resposta de Classificação, Simulação e Auditoria inclui o identificador da Versão das tabelas.
- Mudança incompatível num contrato público (onda 4) exige nova versão do endpoint.

## Frontend

- Web: Tailwind v4 + shadcn/ui (Radix). App: NativeWind + react-native-reusables. Ver ADR 0006.
- **Nenhum valor visual solto**: cor, fonte, espaçamento, raio, sombra e duração vêm do pacote `ui-tokens`. Tema claro e escuro sempre.
- Componente novo nasce no Ladle, com seus estados (vazio, carregando, erro, desabilitado), antes de ser usado numa tela. O CI confere toda história: axe nos dois temas, teclado e regressão visual por screenshot. Imagem de referência nova ou mudada: `pnpm --filter @conferai/web catalogo:visual atualizar` (Docker, Linux x64) e revise o diff das imagens no PR.
- Toda tela segue o `DESIGN.md` e um protótipo aprovado. Mudança visual relevante passa pela revisão cruzada (Impeccable ↔ Hallmark) e pela aprovação do Douglas.
- Acessibilidade WCAG 2.2 AA: contraste, foco visível, navegação por teclado, `prefers-reduced-motion`, rótulos em todo campo.
- Números, valores e códigos fiscais em fonte com algarismos tabulares e alinhados à direita em tabelas.

## Erros

- Erros esperados são **exceções de domínio tipadas** (ex.: `LimiteDoPlanoAtingido`, `EmpresaAtendidaNaoEncontrada`), cada uma com código estável.
- Um único ponto na API converte exceções em respostas **RFC 9457** (`application/problem+json`) com `type`, `title` em português, `status` e o código estável.
- Erro inesperado vira 500 genérico para o cliente e registro completo no log e no GlitchTip.
- Nunca engolir erro em silêncio. `catch` só onde há algo útil a fazer.

## Isolamento entre Contas

- Toda tabela com dado de usuário tem `contaId`. Toda consulta a ela **recebe `contaId` obrigatório**; não existe função de acesso que dispense.
- O `contaId` vem sempre da sessão ou da chave de API, nunca do corpo ou da URL.
- **Todo endpoint tem um teste que tenta acessar recurso de outra Conta** e espera 404. Use o helper `verificarIsolamentoEntreContas` (`apps/api/test/harness/isolamento.ts`): ele cria duas Contas, faz a intrusa tentar cada acesso e confere o 404, a dona normal e o 401 sem sessão. O recurso de exemplo (`recurso-de-exemplo.ts`) mostra o desenho: `exigirConta`, `contaId` no `where` de toda consulta e "não é sua" igual a "não existe".
- Row-Level Security no Postgres fica para a onda 4 (API pública), com ADR próprio.

## Dinheiro e cálculo

- Valores e alíquotas com `decimal.js`. Nunca `number` para dinheiro.
- Política numérica igual à do motor da Receita na versão do oráculo (ADR 0007): conta exata (só a divisão tem limite, 34 dígitos) e **um único arredondamento HALF_EVEN por número publicado**, na casa do leiaute: valor com 2 casas, alíquota e percentual com até 4. O número publicado é o que entra na conta seguinte (base a 2 casas, alíquota efetiva a 4, `vIBS` = soma dos valores já arredondados). Não existe "precisão interna" de escala fixa; ninguém arredonda fora de `packages/motor/src/decimal.ts`.
- No banco, valores em `numeric`; nunca `float`.
- Datas de vigência são datas civis (sem hora); instantes são UTC.

## Banco

- Postgres com Drizzle, um schema Postgres e um `schema.ts` por módulo (`src/<módulo>/schema.ts`). Migrations geradas (`db:gerar`), aplicadas (`db:migrar`) e versionadas; **migration aplicada nunca é editada**, só corrigida por outra.
- Versões das tabelas oficiais são imutáveis: nova versão é nova linha, nada é sobrescrito.
- Histórico de Classificação é só acréscimo: confirmar, corrigir e reabrir geram registros novos.

## Configuração e segredos

- Variáveis de ambiente validadas com Zod na subida da aplicação; a aplicação não sobe com configuração inválida.
- O esquema Zod das variáveis de um módulo mora no módulo (`ambiente` do `modulo.ts`); `config.ts` só compõe. O `.env.example` tem uma seção por módulo, em ordem alfabética.
- Segredos só em variáveis de ambiente (Coolify em produção, `.env` local fora do git). Nunca em código, log ou issue.

## Observabilidade

- Logs JSON estruturados com **pino**, com id de requisição propagado.
- **Proibido logar dado pessoal ou fiscal**: CNPJ, nome, e-mail, descrição de Item, XML, valores de operação. Logue ids.
- Erros vão para o **GlitchTip** hospedado no próprio VPS (compatível com o SDK do Sentry), com remoção de dados pessoais ligada. Nada é enviado a serviços de terceiros para observabilidade.

## Testes

- Ferramentas: **Vitest**, **Testcontainers** (Postgres real), **Playwright** (ponta a ponta).
- Teste verifica **comportamento observável**: resposta HTTP, estado persistido, e-mails e eventos emitidos. Nunca detalhes internos (repositórios, funções privadas, componentes isolados). Refatorar por dentro não deve quebrar teste.
- **Ponto principal: a API HTTP**, com Postgres real. Fakes só para os serviços externos (IA, Stripe, CNPJ, Receita, e-mail), controlados pelo teste. Google e Stripe têm simuladores em `src` (`contas/google-simulado.ts`, `assinaturas/simulado.ts`), usados pelos testes e pelo modo `PROVEDORES_SIMULADOS` de desenvolvimento: não crie um segundo fake.
- **Motor**: testes diferenciais contra o JAR oficial no CI (ADR 0001). Divergência falha o build.
- **Web**: um fluxo ponta a ponta mínimo (cadastro → Empresa atendida → Item → Classificação → Simulação). O acesso (cadastro, confirmação pelo Mailpit, entrar e sair) já tem o seu, contra a API e o Postgres de verdade (`pnpm --filter @conferai/web e2e`); os testes das telas (axe, teclado, visual) usam uma API de Contas falsa. App (onda 4): login e consulta.
- Bug corrigido vem com o teste que o reproduz.
- Avaliação da IA de Classificação roda sob demanda, fora do CI comum.

## Qualidade

- **Biome** para lint e formatação; o CI falha com qualquer aviso.
- Sem dependência nova para o que cabe em poucas linhas ou já existe no projeto.
- Comentário explica o porquê que o código não mostra; não narra o que o código faz.

## Git, PR e CI

- **Uma branch e um PR por ticket**, merge com squash na `main`. `main` protegida: só via PR com CI verde.
- Commits e títulos de PR em **Conventional Commits** em português: `feat(classificacao): confirma Classificação sugerida`.
- O PR referencia a issue (`Closes #N`) e é revisado com `/code-review` antes do merge.
- **GitHub Actions**: tipos, Biome, testes da API, testes diferenciais do motor e ponta a ponta.
- Merge na `main` publica automaticamente pelo Coolify.
- O job `e2e` do CI roda toda `apps/web/playwright.*.config.ts`, menos a dos protótipos: e2e novo é uma config nova (`outputDir: test-results-e2e-<nome>`, portas em `apps/web/testes/e2e-portas.ts`), sem editar o `ci.yml`.

## Documentação

- O PR que muda um comportamento **atualiza a documentação afetada** no mesmo PR: `README.md`, a página do módulo em `docs/arquitetura/<módulo>.md` (o `docs/arquitetura.md` é só o índice), este arquivo, `GLOSSARY.md`, roteiros em `docs/operacao/`.
- Decisão difícil de reverter, surpreendente e com alternativas reais vira ADR em `docs/adr/`.
- Termo novo do domínio entra no `GLOSSARY.md` antes de virar nome no código, na ordem alfabética da seção.
