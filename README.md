# Conferai

SaaS para contadores sobre a Reforma Tributária (CBS, IBS e Imposto Seletivo): Classificação de Itens com base legal citada, Simulação com memória de cálculo, Auditoria de NF-e/NFS-e e API para ERPs, a partir das soluções públicas da Receita Federal.

## Rodando localmente

Requisitos: Node 22+, pnpm 10 e Docker.

```sh
pnpm install
cp .env.example apps/api/.env
docker compose up -d   # Postgres (5432) e Mailpit (SMTP 1025, interface em http://localhost:8025)
pnpm dev               # api em http://localhost:3001 e web em http://localhost:3000
curl localhost:3001/saude
curl localhost:3001/openapi.json   # OpenAPI gerado dos contratos
```

Verificações (as mesmas do CI): `pnpm tipos`, `pnpm lint` e `pnpm test`. Os testes da API sobem um Postgres próprio via Testcontainers, então precisam do Docker rodando.

Estrutura: `apps/api` (Hono sobre Node), `apps/web` (Next.js; protótipos das telas da onda 1 em `/prototipos`, ver `docs/design/prototipos-onda1.md`), `packages/contratos` (esquemas Zod de entrada e saída, de onde sai o OpenAPI) e `packages/motor` (cálculo da Receita).

Configuração da API (validada na subida; a API não sobe com valor inválido): `DATABASE_URL` (obrigatória), `PORT` (padrão 3001) e `LOG_LEVEL` (padrão `info`). Logs são JSON (pino), com `x-request-id` na resposta e no log; erros saem como `application/problem+json` (RFC 9457).

## Documentação

- Escopo do produto: [issue #1](https://github.com/rehvxl/conferai/issues/1)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)
- Estratégia de implementação: [docs/estrategia-implementacao.md](docs/estrategia-implementacao.md)
- Padrões de desenvolvimento: [CODING_STANDARDS.md](CODING_STANDARDS.md)
- Decisões: [docs/adr/](docs/adr/)
- Vocabulário do domínio: [GLOSSARY.md](GLOSSARY.md)
- Pesquisas de apoio: [docs/research/](docs/research/)
- Instruções para agentes: [AGENTS.md](AGENTS.md)
