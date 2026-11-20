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

Verificações (as mesmas do CI): `pnpm tipos`, `pnpm lint` e `pnpm test`. Os testes da API sobem um Postgres próprio via Testcontainers, então precisam do Docker rodando.

Estrutura: `apps/api` (Hono sobre Node), `apps/web` (Next.js; protótipos das telas da onda 1 em `/prototipos`, ver `docs/design/prototipos-onda1.md`), `packages/contratos` (esquemas Zod de entrada e saída, de onde sai o OpenAPI) e `packages/motor` (cálculo da Receita).

Configuração da API (validada na subida; a API não sobe com valor inválido): `DATABASE_URL` e `BETTER_AUTH_SECRET` (mín. 32 caracteres) são obrigatórias; `API_URL` (padrão `http://localhost:3001`), `WEB_URL` (padrão `http://localhost:3000`, origem confiável do cookie e base dos links dos e-mails), `SMTP_URL` (padrão `smtp://localhost:1025`, o Mailpit), `EMAIL_REMETENTE`, `ADMIN_EMAILS` (e-mails do dono do produto, separados por vírgula; só eles usam `/admin/*` e veem a administração na web; padrão vazio), `PORT` (padrão 3001) e `LOG_LEVEL` (padrão `info`). O `.env.example` traz valores de desenvolvimento. Logs são JSON (pino), com `x-request-id` na resposta e no log; erros saem como `application/problem+json` (RFC 9457).

Planos: toda Conta começa no Gratuito (1 Empresa atendida, 20 Classificações e 20 Simulações por mês); o Pro tem Empresas atendidas e Simulações ilimitadas e 1.000 Classificações por mês. O consumo é contado no servidor, por mês de Brasília, pelo módulo `planos` (`registrarConsumo` e `exigirVagaParaEmpresa`, que os módulos de Empresas atendidas, Classificação e Simulação chamam no ponto de uso); passar do limite devolve `402` com o código `limite_do_plano_atingido`. O dono do produto concede e revoga o Plano de uma Conta de teste em `/admin/contas` (motivo obrigatório, data de fim opcional).

Web: sem `API_URL` as telas mostram os dados ilustrativos dos protótipos; com `API_URL` (e `WEB_URL`, a origem da própria web) as telas já ligadas à API (Plano e uso, Contas e Planos) leem e escrevem nela com o cookie de sessão da Conta, e quem não tem sessão vai para `/entrar`. Ponta a ponta (tabelas, Plano e uso, Contas e Planos): `pnpm --filter @conferai/web e2e` (Docker e o banco oficial do oráculo; sobe Postgres, API e o Next).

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
