# Conferai

SaaS para contadores sobre a Reforma Tributária (CBS, IBS e Imposto Seletivo): Classificação de Itens com base legal citada, Simulação com memória de cálculo, Auditoria de NF-e/NFS-e e API para ERPs, a partir das soluções públicas da Receita Federal.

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

Verificações (as mesmas do CI): `pnpm tipos`, `pnpm lint` e `pnpm test`. Os testes da API sobem um Postgres próprio via Testcontainers, então precisam do Docker rodando. O ponta a ponta do acesso (cadastro, e-mail no Mailpit, entrar e sair) roda a pilha de verdade: com o `docker compose up -d` no ar, `pnpm --filter @conferai/web e2e:acesso` (usa `DATABASE_URL`, `SMTP_URL` e `MAILPIT_URL` quando os endereços diferem do compose). `pnpm --filter @conferai/web prototipos:testar` confere as telas (axe, teclado, visual) contra uma API de Contas falsa.

Estrutura: `apps/api` (Hono sobre Node), `apps/web` (Next.js; protótipos das telas da onda 1 em `/prototipos`, ver `docs/design/prototipos-onda1.md`), `packages/contratos` (esquemas Zod de entrada e saída, de onde sai o OpenAPI) e `packages/motor` (cálculo da Receita).

Configuração da API (validada na subida; a API não sobe com valor inválido): `DATABASE_URL` e `BETTER_AUTH_SECRET` (mín. 32 caracteres) são obrigatórias; `API_URL` (padrão `http://localhost:3001`), `WEB_URL` (padrão `http://localhost:3000`, origem confiável do cookie e base dos links dos e-mails), `SMTP_URL` (padrão `smtp://localhost:1025`, o Mailpit), `EMAIL_REMETENTE`, `ADMIN_EMAILS` (e-mails do dono do produto, separados por vírgula; só eles usam `/admin/*` e veem a administração na web; padrão vazio), `FONTE_CNPJ_URL` (padrão `https://brasilapi.com.br`, a fonte pública gratuita de dados cadastrais do CNPJ), `PORT` (padrão 3001) e `LOG_LEVEL` (padrão `info`). O `.env.example` traz valores de desenvolvimento. Logs são JSON (pino), com `x-request-id` na resposta e no log; erros saem como `application/problem+json` (RFC 9457).

Web e API: o navegador só fala com a origem da web. O `proxy.ts` do Next encaminha `/contas/*` à API, de modo que o cookie de sessão pertence à web e o servidor do Next também o enxerga (guarda do painel). A web lê `API_INTERNA_URL` e, na falta dela, `API_URL` (padrão `http://localhost:3001`) a cada requisição; `API_INTERNA_URL` só serve para apontar o login para outra API sem ligar o modo integrado das demais telas. Em produção, `API_URL` da API deve ser a origem pública da web (é dela o endereço de retorno do Google).

Login com Google: opcional, ligado por `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (as duas, ou nenhuma). Crie um "ID do cliente OAuth" do tipo "Aplicativo da Web" no Google Cloud Console e cadastre como URI de redirecionamento autorizado `<API_URL>/contas/auth/callback/google` (em desenvolvimento, `http://localhost:3001/contas/auth/callback/google`). Sem as variáveis o botão do Google some das telas Entrar e Criar Conta; a API recusa o login com 404. Segredos só em variável de ambiente, nunca no repositório.

Planos: toda Conta começa no Gratuito (1 Empresa atendida, 20 Classificações e 20 Simulações por mês); o Pro tem Empresas atendidas e Simulações ilimitadas e 1.000 Classificações por mês. O consumo é contado no servidor, por mês de Brasília, pelo módulo `planos` (`registrarConsumo` e `exigirVagaParaEmpresa`, que os módulos de Empresas atendidas, Classificação e Simulação chamam no ponto de uso); passar do limite devolve `402` com o código `limite_do_plano_atingido`. O dono do produto concede e revoga o Plano de uma Conta de teste em `/admin/contas` (motivo obrigatório, data de fim opcional).

Assinatura do Pro (Stripe, só modo de testes por enquanto): o módulo `assinaturas` abre o Checkout (`POST /contas/eu/assinatura/checkout`, R$ 99 por mês em BRL) e o portal do assinante (`POST /contas/eu/assinatura/portal`: cartão, faturas e cancelamento) e recebe os webhooks em `POST /webhooks/stripe`. **O estado da Assinatura vem só de webhooks** com a assinatura do Stripe verificada e idempotentes (o id do evento é guardado; evento repetido ou fora de ordem não muda nada). Eventos usados: `customer.subscription.created`, `.updated` e `.deleted`. Cancelamento mantém o Pro até o fim do período pago; falha de pagamento avisa o contador por e-mail e dá 7 dias de tolerância (`DIAS_DE_TOLERANCIA`) antes de voltar ao Gratuito, e ao voltar os dados existentes continuam visíveis e só a criação fica bloqueada pelos limites. Variáveis, as três juntas ou nenhuma: `STRIPE_SECRET_KEY` (só `sk_test_`/`rk_test_`), `STRIPE_WEBHOOK_SECRET` (`whsec_...`) e `STRIPE_PRECO_PRO` (o `price_...` mensal do Pro). Sem elas a API sobe normalmente, o botão de assinar fica desabilitado com a explicação e as rotas respondem `503 assinatura_indisponivel`.

Fluxo local com a Stripe CLI:

1. No painel de testes do Stripe, crie o produto "Conferai Pro" com preço recorrente mensal de R$ 99,00 (BRL) e copie o `price_...` para `STRIPE_PRECO_PRO`; em Configurações, ative o portal do assinante (cancelamento no fim do período e troca de cartão) e copie a chave de teste para `STRIPE_SECRET_KEY`.
2. `stripe listen --events customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:3001/webhooks/stripe` imprime o segredo `whsec_...`: ponha-o em `STRIPE_WEBHOOK_SECRET` e reinicie a API.
3. Em `/conta/plano`, Assinar o Pro leva ao checkout; pague com o cartão de teste `4242 4242 4242 4242`. Falha de pagamento: `4000 0000 0000 0341` (a cobrança seguinte falha) ou `stripe trigger customer.subscription.updated` para ver o evento chegar.

Nos testes nada fala com o Stripe: a API usa um fake da porta (`apps/api/test/harness/stripe-fake.ts`) e eventos assinados com o segredo de teste; o e2e sobe um Stripe de mentira em HTTP local (`apps/web/testes/stripe-falso.ts`, `STRIPE_API_URL`).

Web: sem `API_URL` as telas mostram os dados ilustrativos dos protótipos; com `API_URL` (e `WEB_URL`, a origem da própria web) as telas já ligadas à API (Plano e uso, Assinatura, Contas e Planos) leem e escrevem nela com o cookie de sessão da Conta, e quem não tem sessão vai para `/entrar`. Ponta a ponta (tabelas, Plano e uso, Contas e Planos): `pnpm --filter @conferai/web e2e` (Docker e o banco oficial do oráculo; sobe Postgres, API e o Next, e planta uma segunda Versão das tabelas sobre a carga inicial para as telas de comparação, data e histórico).

Banco: Postgres com Drizzle; cada módulo tem seu `schema.ts` e seu schema Postgres. Depois de mudar um `schema.ts`, `pnpm --filter @conferai/api db:gerar` cria a migration em `apps/api/drizzle/` (commite-a; migration aplicada nunca é editada). Em desenvolvimento, os e-mails da API (confirmação, redefinição de senha) aparecem no Mailpit, em http://localhost:8025.

## Documentação

- Escopo do produto: [issue #1](https://github.com/rehvxl/conferai/issues/1)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)
- Estratégia de implementação: [docs/estrategia-implementacao.md](docs/estrategia-implementacao.md)
- Padrões de desenvolvimento: [CODING_STANDARDS.md](CODING_STANDARDS.md)
- Decisões: [docs/adr/](docs/adr/)
- Vocabulário do domínio: [GLOSSARY.md](GLOSSARY.md)
- Pesquisas de apoio: [docs/research/](docs/research/)
- Instruções para agentes: [AGENTS.md](AGENTS.md)
