# Conferai

Antes de codar, leia `CODING_STANDARDS.md`, `docs/arquitetura.md`, os ADRs em `docs/adr/` que tocam a área e o `GLOSSARY.md`. Use os termos do glossário no código, na interface e nas issues. O PR que muda comportamento atualiza a documentação afetada.

Frontend: nenhuma tela antes da trilha de design aprovada (ADR 0006). Leia `PRODUCT.md` e `DESIGN.md`; use as skills `impeccable` e `hallmark` (versão fixa em `.claude/skills/hallmark`), uma revisando a outra. Marca e identidade são do agente `designer`.

## Agent skills

### Issue tracker

Issues ficam no GitHub Issues do repositório (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Labels padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: um `GLOSSARY.md` e `docs/adr/` na raiz. See `docs/agents/domain.md`.
