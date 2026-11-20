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

| Módulo | Responsável por | Onda |
|---|---|---|
| `contas` | Conta, login (e-mail e senha, Google; Apple na onda 4), aceite dos termos | 1 |
| `planos` | Plano, Assinatura (Stripe), Conta de teste, limites e consumo | 1 |
| `empresasAtendidas` | Cadastro por CNPJ com dados públicos | 1 |
| `catalogo` | Itens por Empresa atendida, importação de planilha | 1 |
| `tabelas` | Versões das tabelas (retrato imutável), carga inicial do oráculo 1.7.2, consulta web (NCM, NBS, CST, cClassTrib), sincronização e diff | 1 |
| `classificacao` | Regra → Haiku → validação; sugerida e confirmada; histórico | 1 |
| `simulacao` | Simulação com memória de cálculo; Simulador da Reforma | 1–2 |
| `auditoria` | Auditoria de NF-e/NFS-e, DANFSe (gerador oficial em WASM) | 3 |
| `apiPublica` | Chaves de API, rate limit, sandbox, grupos XML | 4 |

Um módulo só fala com outro pela interface pública dele. Serviços externos (como o e-mail, com SMTP/Mailpit em desenvolvimento) ficam atrás de portas próprias, trocadas por fakes nos testes. O `contas` expõe `exigirConta`, que entrega o `contaId` da sessão aos demais módulos.

## Caminhos principais

**Classificação de um Item**

1. `classificacao` busca a Versão das tabelas vigente em `tabelas`.
2. Se o NCM tem cClassTrib único, a regra responde; senão, o Haiku sugere com a base legal recuperada (RAG).
3. A sugestão é validada contra a Versão das tabelas; inválida ou de baixa confiança fica "a revisar".
4. Grava como **sugerida**, com a Versão das tabelas; só a Conta a torna **confirmada**.

**Simulação**

1. `simulacao` monta a operação a partir dos Itens e suas Classificações.
2. Chama o `motor` com a operação e a Versão das tabelas. O motor devolve o resultado, a memória de cálculo e o identificador da versão que usou.
3. Grava entrada, resultado, memória de cálculo e versão; marca se usou Classificação não confirmada.

**Sincronização das tabelas** (diária, no worker)

1. Consulta `dados-abertos/versao` e, se a versão mudou, baixa o pacote offline público (`download/url`).
2. Se mudou, grava nova Versão das tabelas imutável e calcula o diff entre a vigente anterior e a nova.
3. Registra alerta operacional para o dono em falha ou formato inesperado; nova versão também gera alerta até existir AD3.

## Infraestrutura

Um VPS (ADR 0005) com Coolify publicando `web`, `api`, `worker`, Postgres e GlitchTip a cada merge na `main`. Backups do Postgres copiados para fora do VPS. Roteiros de operação em `docs/operacao/`.
