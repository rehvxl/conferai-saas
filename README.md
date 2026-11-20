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
```

Verificações (as mesmas do CI): `pnpm tipos`, `pnpm lint` e `pnpm test`. Os testes da API sobem um Postgres próprio via Testcontainers, então precisam do Docker rodando.

Estrutura: `apps/api` (Hono sobre Node), `apps/web` (Next.js) e `packages/` (pacotes compartilhados, ainda vazio).

## Documentação

- Escopo do produto: [issue #1](https://github.com/rehvxl/conferai/issues/1)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)
- Estratégia de implementação: [docs/estrategia-implementacao.md](docs/estrategia-implementacao.md)
- Padrões de desenvolvimento: [CODING_STANDARDS.md](CODING_STANDARDS.md)
- Decisões: [docs/adr/](docs/adr/)
- Vocabulário do domínio: [GLOSSARY.md](GLOSSARY.md)
- Pesquisas de apoio: [docs/research/](docs/research/)
- Instruções para agentes: [AGENTS.md](AGENTS.md)
