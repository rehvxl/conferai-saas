# Hospedagem num VPS Hostinger KVM 2 em São Paulo, com Coolify e observabilidade própria

Tudo roda num único VPS Hostinger KVM 2 (2 vCPU, 8 GB) em São Paulo, gerenciado pelo Coolify (deploy por git push, TLS, backup do Postgres): web, API, worker, Postgres e GlitchTip para erros. Agentes operam a infraestrutura pela API/MCP da Hostinger; compras exigem autorização humana. A hospedagem compartilhada "Headless" da Hostinger foi descartada por não ter workers em segundo plano, Docker ou processos longos, e por cortar requisições em 120 s. Manter a observabilidade no próprio VPS (GlitchTip em vez de Sentry) evita enviar dados de erro a terceiros.

## Consequences

- Trocar de região do VPS exige reinstalação e apaga dados e snapshots: a região é praticamente definitiva.
- Um único servidor é ponto único de falha; os backups do Postgres precisam ser copiados para fora do VPS.
