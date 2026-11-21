# Arquitetura

Visão geral do Conferai. Regras de código em `CODING_STANDARDS.md`; porquês em `docs/adr/`; termos em `GLOSSARY.md`; escopo do produto na spec (issue #1).

## Peças

```mermaid
flowchart LR
  subgraph Clientes
    web[web · Next.js]
    app[app · Expo · onda 4]
    erp[ERPs · API pública · onda 4]
  end

  subgraph VPS["VPS Hostinger KVM 2 · São Paulo · Coolify"]
    api[api · Hono]
    worker[worker · jobs]
    pg[(Postgres)]
    gt[GlitchTip]
  end

  motor{{pacote motor · TS puro}}
  contratos{{pacote contratos · Zod}}

  web --> api
  app --> api
  erp --> api
  api --> pg
  worker --> pg
  api -. usa .-> motor
  worker -. usa .-> motor
  app -. embarca .-> motor
  web -. tipos .-> contratos
  app -. tipos .-> contratos
  api -. tipos .-> contratos
  api --> gt
  worker --> gt

  api --> anthropic[Anthropic · Haiku]
  worker --> anthropic
  api --> stripe[Stripe]
  stripe -- webhooks --> api
  api --> cnpj[Fonte pública de CNPJ]
  worker --> receita[Endpoints públicos e GitHub da Receita]
```

- **web**: painel do contador e páginas públicas (incluindo o Simulador público limitado).
- **api**: única porta de entrada; autenticação (Better Auth, ADR 0009; sessão por cookie), Planos e limites, e todos os módulos do domínio.
- **worker**: processa a fila de jobs no Postgres (ADR 0003): sincronização das Versões das tabelas, Classificação em lote, Auditoria em massa.
- **motor**: cálculo de CBS/IBS/IS portado da Receita (ADR 0001); função pura, recebe as tabelas como parâmetro. Inclui o Simples Nacional (ADR 0008). Testado contra os JAR oficiais no CI (`packages/motor/README.md`).
- **contratos**: esquemas Zod de entrada e saída; geram o OpenAPI (servido em `/openapi.json`) e o cliente tipado.

## Módulos da API

| Módulo | Responsável por | Onda | Documentação |
|---|---|---|---|
| `apiPublica` | Chaves de API, rate limit, sandbox, grupos XML | 4 | a criar com o módulo |
| `assinaturas` | Assinatura do Pro no Stripe: Checkout, portal do assinante e webhooks | 1 | [`docs/arquitetura/assinaturas.md`](arquitetura/assinaturas.md) |
| `avisos` | Central de avisos por Conta; job de nova Versão afetando Itens confirmados | 1 | [`docs/arquitetura/avisos.md`](arquitetura/avisos.md) |
| `auditoria` | Auditoria de NF-e/NFS-e, DANFSe (gerador oficial em WASM) | 3 | a criar com o módulo |
| `catalogo` | Itens por Empresa atendida (criar, editar, excluir, listar por estado da Classificação e buscar) | 1 | [`docs/arquitetura/catalogo.md`](arquitetura/catalogo.md) |
| `classificacao` | Regra (implementada) → Haiku → validação (#31); sugerida e confirmada; histórico só de acréscimo | 1 | [`docs/arquitetura/classificacao.md`](arquitetura/classificacao.md) |
| `contas` | Conta, login (e-mail e senha, Google; Apple na onda 4), aceite dos termos | 1 | [`docs/arquitetura/contas.md`](arquitetura/contas.md) |
| `email` | Porta de e-mail (SMTP; Mailpit em desenvolvimento) | 1 | a criar com o módulo |
| `empresasAtendidas` | Cadastro por CNPJ com dados públicos | 1 | [`docs/arquitetura/empresasAtendidas.md`](arquitetura/empresasAtendidas.md) |
| `importacao` | Importação de Itens por planilha (CSV e XLSX): prévia, mapeamento de colunas, relatório por linha e duplicados | 1 | [`docs/arquitetura/importacao.md`](arquitetura/importacao.md) |
| `planos` | Plano, Conta de teste, limites e consumo | 1 | [`docs/arquitetura/planos.md`](arquitetura/planos.md) |
| `simplesNacional` | Atividades e Classificação do Simples Nacional por data e Simulação de CBS e IBS, com o aviso de que a alíquota efetiva do PGDAS-D não é coberta | 4 | [`docs/arquitetura/simplesNacional.md`](arquitetura/simplesNacional.md) |
| `simulacao` | Simulação com memória de cálculo; Simulador da Reforma | 1–2 | [`docs/arquitetura/simulacao.md`](arquitetura/simulacao.md) |
| `simulados` | Google e Stripe simulados para uso local (`PROVEDORES_SIMULADOS`) | 1 | [`docs/arquitetura/simulados.md`](arquitetura/simulados.md) |
| `sugestaoIa` | Sugestão de Classificação por IA (Haiku ou simulado), cache, validação e orçamento | 1 | [`docs/arquitetura/sugestao-ia.md`](arquitetura/sugestao-ia.md) |
| `tabelas` | Versões das tabelas (retrato imutável), carga inicial do oráculo 1.7.2, consulta web (NCM, NBS, CST, cClassTrib) por Versão ou por data, sincronização, diferenças entre Versões e histórico de um código | 1 | [`docs/arquitetura/tabelas.md`](arquitetura/tabelas.md) |

Um módulo só fala com outro pela interface pública dele. Serviços externos (como o e-mail, com SMTP/Mailpit em desenvolvimento) ficam atrás de portas próprias, trocadas por fakes nos testes. Cada módulo tem a sua página em `docs/arquitetura/<módulo>.md` (regras, decisões e caminhos principais dele); este índice só aponta.

### Registro de módulos

Módulo novo da API = **um diretório novo e uma linha** em `apps/api/src/modulos.ts` (ordem alfabética); nenhum outro arquivo central muda. O descritor mora em `apps/api/src/<módulo>/modulo.ts` (`definirModulo`, tipos em `src/modulo.ts`) e declara só o que o módulo tem:

- `ambiente`: esquema Zod das variáveis de ambiente do módulo (`config.ts` só compõe); a seção do módulo no `.env.example`, em ordem alfabética, é dele.
- `portas` e `dependencias`: do ambiente para as implementações reais das portas e a configuração que `criarApp` recebe (`main.ts` só junta).
- `criar`: o serviço do módulo, criado na primeira leitura (`contexto.servicos.<nome>`), então a ordem da lista não importa; chega às rotas pelo contexto do Hono com o nome do módulo.
- `middleware` e `rotas`: o que o módulo registra na API.
- `worker`: variáveis, portas, jobs por tipo e agendamentos do worker.

O que o módulo acrescenta aos tipos do núcleo (`Dependencias`, `Portas`, `PortasObrigatorias`, variáveis do contexto) ele declara no próprio `modulo.ts`, por declaration merging. O harness de testes percorre a lista e, para cada módulo, usa o fake dele em `apps/api/test/harness/modulos/<módulo>.ts`, se existir. `apps/api/test/modulos.test.ts` mostra um módulo de exemplo entrando só pelo descritor e pela linha na lista.

### Web

O mesmo princípio vale nos registros que toda tela editava: cada área declara os seus itens em arquivo próprio e o arquivo central só agrega, uma linha por área em ordem alfabética: telas dos protótipos em `apps/web/prototipo/areas/<área>.ts` (agregadas em `prototipo/rotas.ts`), destinos e ações da paleta de comandos em `apps/web/componentes/painel/paleta/<área>.ts` (`paleta.ts`) e abas da Empresa atendida em `apps/web/componentes/painel/abas/<área>.ts` (`abas-da-empresa.tsx`). A posição dos itens da paleta e das abas vem do campo `ordem` de cada um.

## Caminhos principais

Ficam na página do módulo que os têm como dono: [`classificacao`](arquitetura/classificacao.md) (Classificação de um Item), [`simulacao`](arquitetura/simulacao.md) (Simulação) e [`tabelas`](arquitetura/tabelas.md) (sincronização das tabelas, consulta por data, diferenças e histórico).

## Infraestrutura

Um VPS (ADR 0005) com Coolify publicando `web`, `api`, `worker`, Postgres e GlitchTip a cada merge na `main`. Backups do Postgres copiados para fora do VPS. Roteiros de operação em `docs/operacao/`.
