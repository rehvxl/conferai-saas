# Conferai

Antes de codar, leia `CODING_STANDARDS.md`, `docs/arquitetura.md`, os ADRs em `docs/adr/` que tocam a área e o `GLOSSARY.md`. Use os termos do glossário no código, na interface e nas issues. O PR que muda comportamento atualiza a documentação afetada.

Frontend: nenhuma tela antes da trilha de design aprovada (ADR 0006). Leia `PRODUCT.md` e `DESIGN.md`; use as skills `impeccable` e `hallmark` (versão fixa em `.claude/skills/hallmark`), uma revisando a outra. Marca e identidade são do agente `designer`.

## Como trabalhar aqui (agentes)

- Parta da branch de integração do ticket (hoje `onda-1`), com um commit por entrega e **um push só no fim** da rodada.
- Não use `git push --force`, `reset --hard` nem `branch -D`. Commits em português (Conventional Commits), com `user.email` no domínio `noreply` do GitHub; **sem** trailers `Co-authored-by` (o hook local remove se escaparem).
- Migration versionada só como último passo, depois do merge da branch base no destino.
- Antes do push, rode `pnpm verificar` (equivalente ao CI) e **cole a tabela resumo** no relatório. Não apague caches globais nem contêineres Docker que o script não criou.
- Leia `GLOSSARY.md` e siga a convenção de módulos abaixo. Detalhes da verificação: `scripts/README.md`.

## Convenção de módulos (evita conflito entre agentes em paralelo)

Módulo novo da API = **um diretório novo com `modulo.ts` e uma linha** em `apps/api/src/modulos.ts` (ordem alfabética); `app.ts`, `main.ts`, `config.ts`, o worker e o harness só percorrem a lista. Variáveis de ambiente: no `ambiente` do módulo e numa seção do `.env.example` (ordem alfabética). Documentação: `docs/arquitetura/<módulo>.md` (o `docs/arquitetura.md` é só o índice). Web: cada área declara as suas telas de protótipo (`apps/web/prototipo/areas/`), itens da paleta (`componentes/painel/paleta/`) e abas da Empresa atendida (`componentes/painel/abas/`) em arquivo próprio; o arquivo central só agrega. E2e novo: `apps/web/playwright.<nome>.config.ts` (o job `e2e` do CI o descobre) e portas em `apps/web/testes/e2e-portas.ts`; o `ci.yml` não muda. Termos novos no `GLOSSARY.md` entram na ordem alfabética da seção. Detalhes em `docs/arquitetura.md` ("Registro de módulos") e `CODING_STANDARDS.md`.

## Minutos do CI (GitHub Actions)

O plano gratuito tem cota mensal de minutos. O CI só roda os jobs pesados que o PR toca (filtro por caminho) e um push novo cancela a execução anterior. Por isso: **rode a verificação completa localmente antes do push** (`pnpm tipos`, `pnpm lint`, `pnpm test`, `next build` e os e2e/protótipos da área) e **faça um push só por rodada**, juntando as correções; não empurre commits um a um para "ver se o CI passa".

## Agent skills

### Issue tracker

Issues ficam no GitHub Issues do repositório (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Labels padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: um `GLOSSARY.md` e `docs/adr/` na raiz. See `docs/agents/domain.md`.
