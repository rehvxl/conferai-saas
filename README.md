# Conferai

SaaS para contadores sobre a Reforma Tributária (CBS, IBS e Imposto Seletivo): Classificação de Itens com base legal citada, Simulação com memória de cálculo, Auditoria de NF-e/NFS-e e API para ERPs, a partir das soluções públicas da Receita Federal.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/readme/itens-e-classificacao-escuro.webp">
  <img alt="Itens de uma Empresa atendida com o painel do Item aberto: estado da Classificação, NBS, CST, cClassTrib, Versão das tabelas e base legal" src="docs/imagens/readme/itens-e-classificacao.webp">
</picture>

## Por que existe

A Receita publicou calculadoras oficiais da reforma, mas elas só calculam. Não dizem qual CST e cClassTrib vale para cada Item, não guardam nada por cliente e não mostram qual versão das tabelas gerou o resultado. Para o contador, o difícil não é a conta: é explicar o resultado ao cliente e ao fisco. No Conferai, todo resultado mostra a base legal, a Versão das tabelas que o gerou e, quando houver, quem confirmou e quando.

## O que ele faz

**Classificação de Itens.** NCM ou NBS → CST e cClassTrib. A sugestão vem da regra, quando a tabela dá resposta única, ou da IA, com justificativa e confiança; só o contador a torna confirmada. Cada Classificação cita a LC 214/2025 e guarda a Versão das tabelas. Quando sai uma Versão nova que afeta Itens confirmados, o painel avisa.

**Simulação com memória de cálculo.** CBS, IBS e IS por Item, etapa por etapa, com a base legal de cada linha.

![Memória de cálculo de uma Simulação: base de cálculo, alíquota e valor de CBS, IBS e IS por Item](docs/imagens/readme/simulacao-memoria.webp)

**Transição até 2033.** A carga ano a ano e Cenários comparados lado a lado, com tabela e gráfico, para levar ao cliente.

![Comparação de três Cenários: carga total ano a ano de 2026 a 2033 e gráfico](docs/imagens/readme/transicao-cenarios.webp)

**Carteira de Empresas atendidas.** Cada CNPJ com seus Itens, Simulações e pendências; troca rápida da Empresa ativa.

![Lista de Empresas atendidas com regime e pendências de cada CNPJ](docs/imagens/readme/empresas-atendidas.webp)

**Simulador público.** A transição ano a ano sem Conta e sem guardar nada.

![Simulador público com o resultado ano a ano da carga de CBS e IBS](docs/imagens/readme/simulador-publico.webp)

Além disso: Planos com limites contados no servidor, Assinatura via Stripe, login com Google, API com OpenAPI gerado dos contratos e provedores simulados para rodar tudo sem credenciais. As imagens usam os dados ilustrativos dos protótipos.

**Stack:** Next.js (web), Hono sobre Node (API), Postgres com Drizzle, contratos em Zod e o motor de cálculo da Receita portado para TypeScript, conferido contra o JAR oficial nos testes ([ADR 0001](docs/adr/0001-portar-motor-da-receita-para-typescript.md)).

## Rodando localmente

Requisitos: Node 22+, pnpm 10 e Docker.

```sh
pnpm install
cp .env.example apps/api/.env
docker compose up -d   # Postgres (5432) e Mailpit (SMTP 1025, interface em http://localhost:8025)
pnpm --filter @conferai/api db:migrar   # aplica as migrations (a API também aplica ao subir)
pnpm dev               # api em http://localhost:3001 e web em http://localhost:3000
curl localhost:3001/saude
curl localhost:3001/openapi.json   # OpenAPI gerado dos contratos
```

Com o `.env.example` copiado, Google e Stripe já funcionam **simulados**, sem credenciais (seção "Provedores simulados"): `pnpm dev`, abra http://localhost:3000/cadastro e use "Continuar com o Google".

Verificações (as mesmas do CI): `pnpm tipos`, `pnpm lint` e `pnpm test`. Os testes da API sobem um Postgres próprio via Testcontainers, então precisam do Docker rodando. O ponta a ponta do acesso (cadastro, e-mail no Mailpit, entrar e sair) roda a pilha de verdade: com o `docker compose up -d` no ar, `pnpm --filter @conferai/web e2e:acesso` (usa `DATABASE_URL`, `SMTP_URL` e `MAILPIT_URL` quando os endereços diferem do compose; inclui o e2e dos provedores simulados). `pnpm --filter @conferai/web prototipos:testar` confere as telas (axe, teclado, visual) contra uma API de Contas falsa.

Estrutura: `apps/api` (Hono sobre Node), `apps/web` (Next.js; protótipos das telas da onda 1 em `/prototipos`, ver `docs/design/prototipos-onda1.md`), `packages/contratos` (esquemas Zod de entrada e saída, de onde sai o OpenAPI) e `packages/motor` (cálculo da Receita).

Configuração da API (validada na subida; a API não sobe com valor inválido): `DATABASE_URL` e `BETTER_AUTH_SECRET` (mín. 32 caracteres) são obrigatórias; `API_URL` (padrão `http://localhost:3001`), `WEB_URL` (padrão `http://localhost:3000`, origem confiável do cookie e base dos links dos e-mails), `SMTP_URL` (padrão `smtp://localhost:1025`, o Mailpit), `EMAIL_REMETENTE`, `ADMIN_EMAILS` (e-mails do dono do produto, separados por vírgula; só eles usam `/admin/*` e veem a administração na web; padrão vazio), `FONTE_CNPJ_URL` (padrão `https://brasilapi.com.br`, a fonte pública gratuita de dados cadastrais do CNPJ), `PORT` (padrão 3001), `LOG_LEVEL` (padrão `info`), `NODE_ENV` e `PROVEDORES_SIMULADOS` (ver "Provedores simulados"). O `.env.example` traz valores de desenvolvimento. Logs são JSON (pino), com `x-request-id` na resposta e no log; erros saem como `application/problem+json` (RFC 9457).

Web e API: o navegador só fala com a origem da web. O `proxy.ts` do Next encaminha `/contas/*` à API, de modo que o cookie de sessão pertence à web e o servidor do Next também o enxerga (guarda do painel). A web lê `API_INTERNA_URL` e, na falta dela, `API_URL` (padrão `http://localhost:3001`) a cada requisição; `API_INTERNA_URL` só serve para apontar o login para outra API sem ligar o modo integrado das demais telas. Em produção, `API_URL` da API deve ser a origem pública da web (é dela o endereço de retorno do Google).

Login com Google: opcional, ligado por `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (as duas, ou nenhuma). Crie um "ID do cliente OAuth" do tipo "Aplicativo da Web" no Google Cloud Console e cadastre como URI de redirecionamento autorizado `<API_URL>/contas/auth/callback/google` (em desenvolvimento, `http://localhost:3001/contas/auth/callback/google`). Sem as variáveis (e sem o modo simulado) o botão do Google some das telas Entrar e Criar Conta; a API recusa o login com 404. Segredos só em variável de ambiente, nunca no repositório.

Planos: toda Conta começa no Gratuito (1 Empresa atendida, 20 Classificações e 20 Simulações por mês); o Pro tem Empresas atendidas e Simulações ilimitadas e 1.000 Classificações por mês. O consumo é contado no servidor, por mês de Brasília, pelo módulo `planos` (`registrarConsumo` e `exigirVagaParaEmpresa`, que os módulos de Empresas atendidas, Classificação e Simulação chamam no ponto de uso); passar do limite devolve `402` com o código `limite_do_plano_atingido`. O dono do produto concede e revoga o Plano de uma Conta de teste em `/admin/contas` (motivo obrigatório, data de fim opcional).

Assinatura do Pro (Stripe, só modo de testes por enquanto): o módulo `assinaturas` abre o Checkout (`POST /contas/eu/assinatura/checkout`, R$ 99 por mês em BRL) e o portal do assinante (`POST /contas/eu/assinatura/portal`: cartão, faturas e cancelamento) e recebe os webhooks em `POST /webhooks/stripe`. **O estado da Assinatura vem só de webhooks** com a assinatura do Stripe verificada e idempotentes (o id do evento é guardado; evento repetido ou fora de ordem não muda nada). Eventos usados: `customer.subscription.created`, `.updated` e `.deleted`. Cancelamento mantém o Pro até o fim do período pago; falha de pagamento avisa o contador por e-mail e dá 7 dias de tolerância (`DIAS_DE_TOLERANCIA`) antes de voltar ao Gratuito, e ao voltar os dados existentes continuam visíveis e só a criação fica bloqueada pelos limites. Variáveis, as três juntas ou nenhuma: `STRIPE_SECRET_KEY` (só `sk_test_`/`rk_test_`), `STRIPE_WEBHOOK_SECRET` (`whsec_...`) e `STRIPE_PRECO_PRO` (o `price_...` mensal do Pro). Sem elas (e sem o modo simulado) a API sobe normalmente, o botão de assinar fica desabilitado com a explicação e as rotas respondem `503 assinatura_indisponivel`.

Fluxo local com a Stripe CLI:

1. No painel de testes do Stripe, crie o produto "Conferai Pro" com preço recorrente mensal de R$ 99,00 (BRL) e copie o `price_...` para `STRIPE_PRECO_PRO`; em Configurações, ative o portal do assinante (cancelamento no fim do período e troca de cartão) e copie a chave de teste para `STRIPE_SECRET_KEY`.
2. `stripe listen --events customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:3001/webhooks/stripe` imprime o segredo `whsec_...`: ponha-o em `STRIPE_WEBHOOK_SECRET` e reinicie a API.
3. Em `/conta/plano`, Assinar o Pro leva ao checkout; pague com o cartão de teste `4242 4242 4242 4242`. Falha de pagamento: `4000 0000 0000 0341` (a cobrança seguinte falha) ou `stripe trigger customer.subscription.updated` para ver o evento chegar.

Nos testes nada fala com o Stripe: a API usa um fake da porta (`apps/api/test/harness/stripe-fake.ts`) e eventos assinados com o segredo de teste; o e2e sobe um Stripe de mentira em HTTP local (`apps/web/testes/stripe-falso.ts`, `STRIPE_API_URL`).

Web: sem `API_URL` as telas mostram os dados ilustrativos dos protótipos; com `API_URL` (e `WEB_URL`, a origem da própria web) as telas já ligadas à API (Plano e uso, Assinatura, Contas e Planos) leem e escrevem nela com o cookie de sessão da Conta, e quem não tem sessão vai para `/entrar`. Ponta a ponta (tabelas, Plano e uso, Contas e Planos): `pnpm --filter @conferai/web e2e` (Docker e o banco oficial do oráculo; sobe Postgres, API e o Next, e planta uma segunda Versão das tabelas sobre a carga inicial para as telas de comparação, data e histórico).

Provedores simulados (desenvolvimento): `PROVEDORES_SIMULADOS=true` troca o Google e o Stripe por versões locais, para usar o produto inteiro sem credenciais. **É o padrão em desenvolvimento**: fica ligado quando `NODE_ENV` não é `production` e não há `GOOGLE_*` nem `STRIPE_*` configurados (o `.env.example` já o liga). Para desligar, defina `PROVEDORES_SIMULADOS=false` (e as credenciais reais, ver "Login com Google" e "Assinatura do Pro"); com `true` explícito ele vale mesmo havendo credenciais, e a API avisa no log ao subir. **A API recusa subir com ele ligado quando `NODE_ENV=production`.** Tudo na tela vem marcado como "simulado" (avisos nas telas Entrar, Criar Conta e Plano e uso, e em cada tela simulada).

- **Google:** "Entrar com o Google" leva a `/simulado/google`, uma tela local de consentimento: escolha uma conta de exemplo ou digite um e-mail e continue como "verificado" ou "não verificado", ou cancele. O retorno segue pelo mesmo caminho do provedor real (`/contas/auth/callback/google`): e-mail verificado liga a Conta existente com o mesmo e-mail ou cria uma nova, que passa pelo aceite dos termos (A2); e-mail não verificado nunca liga nem cria Conta.
- **Stripe:** "Assinar o Pro" leva a um checkout local (`/simulado/stripe/<sessão>`): pagar com o cartão aprovado, tentar o recusado (nada acontece) ou cancelar. Aprovar entrega à API o `customer.subscription.created` **assinado com o segredo do webhook**, pelo mesmo processamento do webhook real, então estado, idempotência e e-mails são os de verdade. "Gerenciar Assinatura" abre o portal simulado: cancelar no fim do período e trocar o cartão (o aprovado resolve um pagamento pendente).
- **Painel de desenvolvimento** (`/simulado`, link na tela Plano e uso): na Assinatura da Conta logada, "Disparar falha de pagamento" envia `customer.subscription.updated` com `past_due` (aviso por e-mail e Prazo de tolerância) e "Encerrar o prazo de tolerância" envia `customer.subscription.deleted`, o que o Stripe faz ao esgotar as cobranças, e a Conta volta ao Gratuito.
- Só existem com o modo ligado: as rotas `/simulado/*` da API e as telas da web respondem 404 fora dele. As sessões de checkout e portal ficam em memória (reiniciar a API as perde).
- Os testes reaproveitam os mesmos simuladores (`apps/api/src/contas/google-simulado.ts` e `apps/api/src/assinaturas/simulado.ts`); o e2e (`pnpm --filter @conferai/web e2e:acesso`, arquivo `simulados.e2e.spec.ts`) percorre os dois fluxos, o painel e o axe das telas simuladas.

Banco: Postgres com Drizzle; cada módulo tem seu `schema.ts` e seu schema Postgres. Depois de mudar um `schema.ts`, `pnpm --filter @conferai/api db:gerar` cria a migration em `apps/api/drizzle/` (commite-a; migration aplicada nunca é editada). Em desenvolvimento, os e-mails da API (confirmação, redefinição de senha) aparecem no Mailpit, em http://localhost:8025.

## Documentação

- Escopo do produto: [PRODUCT.md](PRODUCT.md). As referências a issues (`#1`, `#86`...) nos documentos e commits são do repositório de desenvolvimento, que é privado.
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)
- Estratégia de implementação: [docs/estrategia-implementacao.md](docs/estrategia-implementacao.md)
- Padrões de desenvolvimento: [CODING_STANDARDS.md](CODING_STANDARDS.md)
- Decisões: [docs/adr/](docs/adr/)
- Vocabulário do domínio: [GLOSSARY.md](GLOSSARY.md)
- Pesquisas de apoio: [docs/research/](docs/research/)
- Instruções para agentes: [AGENTS.md](AGENTS.md)

## Licença

[MIT](LICENSE).
