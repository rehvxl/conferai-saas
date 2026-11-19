# Gateways e roteadores de LLM para a Classificação

Pesquisa feita em 2026-11-19. Pergunta: vale pôr um gateway/roteador de LLM entre a API (Hono/Node no VPS Hostinger KVM 2 com Coolify) e os provedores para baratear cada Classificação sugerida por IA, sem perder qualidade? Preços em USD por milhão de tokens (MTok), tirados das páginas oficiais na data acima. Preços de IA mudam todo mês: confira antes de decidir.

## TL;DR

- **O preço do modelo pesa mais que o do gateway.** De Haiku 5.5 para Sonnet 5.5 a conta sobe ~20×. Os gateways comerciais cobram 0–5,5%, e os self-hosted não cobram nada pelo software.
- **Nenhum gateway economiza tokens além do que o provedor já oferece.** O desconto de cache de prompt e de Batch é do provedor; o gateway no máximo o repassa. O único recurso próprio deles é o cache de *resposta* (exato ou semântico). Para Classificação, o semântico é perigoso (veja abaixo).
- **Recomendação:** começar **sem gateway**. Chamar a Anthropic direto com `@anthropic-ai/sdk`, usando Haiku 5.5 com effort baixo, saída estruturada, cache de prompt no prefixo fixo, Batch API para catálogos inteiros e um roteamento em cascata no próprio código, que escala para o Sonnet 5.5 quando a validação falha ou a confiança é baixa. Custo estimado: **US$ 0,30–1,50 por 1.000 Classificações**. Reavaliar um gateway (OpenRouter com BYOK ou Cloudflare AI Gateway) só quando houver um segundo provedor de fato.

## 1. Gateways e roteadores

| Opção | Cobrança | Recursos de economia | API / SDK TS | Self-host no VPS | Privacidade |
|---|---|---|---|---|---|
| **OpenRouter** (SaaS) | Sem markup no token. Taxa de **5,5%** na compra de créditos (mín. US$ 0,80; 8% no plano Business). BYOK grátis até US$ 25k/mês de inferência a preço de tabela, depois 5% | Repassa o cache de prompt (`cache_control` da Anthropic, automático ou explícito), fallback entre provedores e Auto Router sem taxa extra | Compatível com OpenAI; SDK próprio | Não | Não registra prompt e resposta por padrão (opt-in dá 1% de desconto). ZDR por conta ou por requisição (parâmetro `zdr`). Mais um processador dos dados no caminho |
| **LiteLLM Proxy** (OSS, Python) | Grátis self-hosted; Enterprise pago | Fallback, roteamento, orçamento/limites por chave, usuário e time, cache de resposta exato (Redis, disco, memória) e semântico (Redis/Qdrant) | Compatível com OpenAI | Sim, mas é pesado: a doc manda começar com **1 vCPU + 4 GiB por worker**. Orçamentos e chaves exigem Postgres; Redis entra a partir de mais de um worker | Os dados ficam no seu VPS. `store_prompts_in_spend_logs` grava os prompts no banco (deixar desligado) |
| **Portkey Gateway** (OSS, Node/TS) | Gateway OSS grátis. A página de preços do SaaS (`portkey.ai/pricing`) hoje redireciona para a Palo Alto Networks, então o SaaS virou produto enterprise | Fallback, retries, load balancing, cache, guardrails | Compatível com OpenAI; roda com `npx @portkey-ai/gateway` | Sim, Node leve (Docker/Node/Workers). Consumo de RAM não publicado | Self-host mantém os dados locais |
| **Cloudflare AI Gateway** (SaaS na borda) | Recursos centrais grátis (analytics, cache, rate limit). Unified Billing cobra **5%** sobre os créditos comprados, sem markup no token. Logs seguem o preço do Workers Logs | Cache de resposta **exato** (sem semântico), rate limit, fallback, custo por requisição | Endpoint compatível com OpenAI e proxy nativo da Anthropic | Não | Por padrão guarda logs **com prompt e resposta**. A coleta pode ser desligada por gateway ou por requisição (`cf-aig-collect-log`, `cf-aig-collect-log-payload`). Tem DLP pago |
| **Vercel AI Gateway** (SaaS) | Preço de tabela com **zero markup**, inclusive BYOK. US$ 5/mês grátis no free tier (modelos limitados). Alguns add-ons (pinning de região, allowlists, BYOK sem fallback) cobram sobretaxa | Fallback, roteamento, BYOK. Por padrão, uma falha com a sua chave refaz a chamada com a chave da Vercel | AI SDK (TS) e API compatível com OpenAI | Não | ZDR disponível no Pro/Enterprise ou para quem comprou créditos |
| **Helicone** (OSS + SaaS) | A doc diz "0% markup". A página de preços avisa que a empresa "agora faz parte da Experiential Labs, detalhes em breve": futuro incerto | Cache de resposta, rate limit customizado, fallback, observabilidade forte | Compatível com OpenAI | Sim (OSS) | Depende do modo; o SaaS guarda logs por design (é ferramenta de observabilidade) |
| **Bifrost** (Maxim, OSS, Go) | Grátis self-hosted | Failover, load balancing, cache semântico, chaves virtuais com orçamento | Compatível com OpenAI | Sim, binário Go leve. Diz que adiciona "<200 µs de overhead a 5k RPS" (número do fornecedor) | Local |
| **OpenRouter Auto Router** (`openrouter/auto`) | Sem taxa extra; paga o modelo escolhido | Escolhe o modelo e o effort por requisição, considerando preço, cache e benchmarks. Dá para limitar com `allowed_models` (ex.: `anthropic/*`) e mudar o `cost_tier` | Via OpenRouter | Não | Mesmas regras do OpenRouter |
| **Not Diamond** | **US$ 0,05 por MTok roteado**, por cima do custo do modelo. Acesso por lista de espera, focado em harness de código | Roteamento aprendido | — | Não | Mais um terceiro vendo o prompt |
| **RouteLLM** (LMSYS, OSS) | Grátis | Roteadores `mf`, `bert`, `causal_llm` treinados com dados de preferência de chat (GPT-4 × Mixtral) | Servidor compatível com OpenAI | Sim (Python; o `bert`/`causal_llm` pede mais RAM ou GPU) | Local |
| **Martian** | Não verificado: `withmartian.com/pricing` retornou 404 | — | — | — | — |

**Latência adicionada.** Nenhum fornecedor publica um número independente. Na prática:
- Gateway na borda (Cloudflare, Vercel, OpenRouter): mais um salto de rede, normalmente dezenas de ms. O OpenRouter só diz que "a latência varia por modelo, provedor e região".
- Self-hosted no mesmo VPS: ~1 ms (Bifrost/Portkey), mas o LiteLLM em Python sob carga é bem mais pesado.
- Nenhum desses é relevante perto dos 1–5 s de uma geração.

**Roteadores "inteligentes".** Foram treinados para chat e código genéricos, não para "descrição de item → cClassTrib". Para este domínio existe um sinal bem melhor e gratuito: **validar a saída de forma determinística** (o cClassTrib existe? é compatível com o NCM e com a Versão das tabelas? a base legal citada saiu do trecho recuperado pelo RAG?) e escalar só quando a validação falhar.

**Cache semântico** (LiteLLM, Bifrost, Helicone). Para Classificação, é arriscado. "Parafuso de aço" e "parafuso de titânio" ficam próximos no embedding, mas podem ter NCM e tratamento diferentes, e o cache devolveria a Classificação errada com toda a confiança. O cache exato (descrição normalizada + NCM + Versão das tabelas) é seguro e fácil de fazer no próprio Postgres.

## 2. Preços dos modelos candidatos (USD/MTok, padrão)

| Modelo | Entrada | Leitura de cache | Saída | Observações |
|---|---|---|---|---|
| Claude Haiku 5.5 | 0,10 | 0,01 | 0,50 | Escrita de cache 5 min: 0,125. Acima de 100k tokens de prompt: 0,50/2,50. Batch: −50% |
| Claude Sonnet 5.5 | 2,00 | 0,10 | 10,00 | Leitura de cache a 0,05× da entrada |
| Claude Opus 5.5 | 4,00 | 0,20 | 20,00 | — |
| OpenAI gpt-6-luna | 0,10 | 0,01 | 0,50 | Batch: −50% |
| OpenAI gpt-6.1-terra | 1,00 | 0,05 | 5,00 | — |
| OpenAI gpt-6.2-sol | 2,00 | 0,10 | 10,00 | — |
| Gemini 3.8 Flash | 0,75 → **1,50 a partir de 2027-01-01** | 0,075 → 0,15 | 3,75 → 7,50 | Preço promocional até 2026-12-31 |
| Gemini 3.5 Flash-Lite | 0,30 | 0,03 | 2,50 | No free tier, o Google usa o conteúdo para melhorar os produtos; no pago, não |
| DeepSeek Flash (V4.1) | 0,30 pico / 0,15 fora de pico | 0,006 / 0,003 | 1,20 / 0,60 | Servidores e jurisdição na China (ver privacidade) |

Recursos da Anthropic que não precisam de gateway:
- Cache de prompt: escrita 1,25× (5 min) ou 2× (1 h); leitura 0,1× (0,05× no Sonnet/Opus 5.5); prefixo mínimo de 512 tokens no Haiku 5.5.
- **Batch API com −50%**, que se soma ao desconto de cache.
- `inference_geo: "us"` custa 1,1×. Não use: o roteamento global sai mais barato e não existe opção Brasil.

## 3. Custo por 1.000 Classificações

Premissas:
- **A (típico):** 3.000 tokens de entrada, dos quais 1.500 são prefixo fixo cacheável (instruções, schema, regras) e 1.500 variam (trechos do RAG + Item), mais 300 de saída.
- **B (Item difícil, RAG maior):** 8.000 de entrada (2.000 cacheáveis) e 500 de saída.
- Os "300 de saída" já **incluem** o raciocínio. Os modelos 5.5 pensam de forma adaptativa e cobram esses tokens como saída. Com `effort: "low"` e saída estruturada isso fica pequeno, mas é preciso medir.

| Modelo | A sem cache | A com cache | B sem cache | B com cache |
|---|---|---|---|---|
| Haiku 5.5 / gpt-6-luna | US$ 0,45 | **US$ 0,32** | US$ 1,05 | US$ 0,87 |
| DeepSeek Flash (pico / fora de pico) | 1,26 / 0,63 | 0,82 / 0,41 | 3,00 / 1,50 | 2,41 / 1,21 |
| Gemini 3.5 Flash-Lite | 1,65 | 1,25 | 3,65 | 3,11 |
| Gemini 3.8 Flash (promo / 2027) | 3,38 / 6,75 | 2,36 / 4,72 | 7,88 / 15,75 | 6,53 / 13,05 |
| gpt-6.1-terra | 4,50 | 3,08 | 10,50 | 8,60 |
| Sonnet 5.5 | 9,00 | 6,15 | 21,00 | 17,20 |
| Opus 5.5 | 18,00 | 12,30 | 42,00 | 34,40 |

**Cenário C, cascata no código** (cenário A com cache; todos passam pelo Haiku 5.5 e uma fração escala para o Sonnet 5.5, pagando os dois):

| Fração escalada | Online | Via Batch API (−50%) |
|---|---|---|
| 10% | US$ 0,93 | US$ 0,47 |
| 20% | US$ 1,55 | US$ 0,77 |

Para dar escala: 100 mil Classificações por IA por mês custam ~US$ 30 só com Haiku, ~US$ 90–155 em cascata e ~US$ 615 só com Sonnet. Os 5,5% do OpenRouter sobre isso dariam US$ 2–8 por mês. O que pesa é o modelo e a taxa de escalonamento, não o gateway.

## 4. Privacidade (dados fiscais de clientes)

- **Direto na Anthropic:** um processador só. A API não treina com os dados por padrão. A retenção padrão é limitada e existe ZDR por contrato; confira os termos atuais em https://privacy.claude.com antes de prometer qualquer coisa a clientes.
- **Gateway SaaS:** acrescenta um operador de dados que precisa entrar no seu registro LGPD e nos termos de uso.
  - OpenRouter: não registra prompts por padrão e permite forçar ZDR.
  - Cloudflare: **registra prompt e resposta por padrão**; desligue.
  - Vercel: ZDR só em plano pago.
- **DeepSeek:** a infraestrutura e a jurisdição chinesas pesam contra ele para dados de Empresas atendidas, mesmo sendo barato. Use no máximo para dados públicos, como a própria tabela NCM.
- **Gemini free tier:** o Google usa o conteúdo para treino. Só no tier pago.
- **Self-host** (LiteLLM, Portkey OSS, Bifrost): nada sai do VPS além da chamada ao provedor.

## 5. Recomendação para o Tributo AI

1. **Sem gateway na v1.** Use `@anthropic-ai/sdk` direto no Hono. Para dev solo e um provedor só, o gateway é mais uma peça para operar, proteger e manter no ar. No KVM 2 de 8 GB, o LiteLLM sozinho pediria metade da RAM.
2. **Modelo padrão: Claude Haiku 5.5** com `effort: "low"`, saída estruturada (`output_config.format`) com campos `ncm`, `cst`, `cClassTrib`, `fundamento` (trechos citados do RAG) e `confianca`, e `max_tokens` baixo.
3. **Cache de prompt:** prefixo fixo primeiro (instruções, regras, schema, exemplos), breakpoint `cache_control` no fim dele, e RAG + Item depois. Confirme o acerto em `usage.cache_read_input_tokens`. Um prefixo mais rico (mais exemplos) sai quase de graça a 0,01/MTok e tende a melhorar a qualidade.
4. **Cascata no código (~30 linhas):** escalar para o **Sonnet 5.5** quando:
   - o validador determinístico rejeitar (cClassTrib inexistente ou incompatível com o NCM na Versão das tabelas);
   - a base legal não estiver entre os trechos recuperados;
   - ou a `confianca` vier baixa.

   Registre a taxa de escalonamento: ela é o principal número de custo.
5. **Batch API** para a importação de catálogo de uma Empresa atendida (milhares de Itens, sem ninguém esperando): −50% sobre tudo, resultado em minutos ou horas. Classificação interativa de um Item avulso continua online.
6. **Cache exato próprio** no Postgres, com chave (descrição normalizada + NCM + Versão das tabelas) → Classificação sugerida. Ele substitui o cache "do gateway" sem o risco do semântico. Decida se esse cache é por Conta ou compartilhado (o compartilhado economiza mais, mas reaproveita dados derivados entre Contas; avalie isso na LGPD).
7. **Orçamento por Conta:** um contador de tokens/custo por Conta e por mês no próprio banco, ligado ao limite do Plano. É simples e evita depender do recurso de "budget" de um gateway.
8. **Resiliência:** o SDK já refaz 429 e 5xx (2 retries). Para recusas e indisponibilidade, use o parâmetro server-side `fallbacks` da Anthropic. Se quiser um segundo provedor de contingência, use o **gpt-6-luna**, que tem preço idêntico ao Haiku 5.5.
9. **Quando reavaliar um gateway:** quando houver ≥2 provedores em produção ou necessidade de failover entre eles. Nessa hora:
   - **OpenRouter com BYOK** (grátis até US$ 25k/mês, ZDR forçado);
   - ou **Cloudflare AI Gateway** com a coleta de logs desligada;
   - ou, se tiver de ser self-hosted, **Bifrost/Portkey OSS** (leves) em vez do LiteLLM.
10. **Antes de fixar o modelo:** monte um conjunto de avaliação com ~200 Itens já classificados por contador. Compare o custo por Classificação *correta*, não por chamada: Haiku low, Haiku medium e Sonnet low. Uma Classificação errada custa muito mais que US$ 0,01.

## Fontes

- Anthropic, preços (cache, batch, Haiku 5.5 long context, data residency): https://platform.claude.com/docs/en/about-claude/pricing
- Anthropic, prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Anthropic, batch: https://platform.claude.com/docs/en/build-with-claude/batch-processing
- OpenRouter, FAQ (taxas, BYOK, logging): https://openrouter.ai/docs/faq
- OpenRouter, planos: https://openrouter.ai/pricing
- OpenRouter, ZDR: https://openrouter.ai/docs/features/zdr
- OpenRouter, prompt caching: https://openrouter.ai/docs/features/prompt-caching
- OpenRouter, Auto Router: https://openrouter.ai/docs/features/model-routing
- LiteLLM, produção e dimensionamento: https://docs.litellm.ai/docs/proxy/prod
- LiteLLM, caching: https://docs.litellm.ai/docs/proxy/caching
- Cloudflare AI Gateway, preços: https://developers.cloudflare.com/ai-gateway/reference/pricing/
- Cloudflare AI Gateway, caching: https://developers.cloudflare.com/ai-gateway/features/caching/
- Cloudflare AI Gateway, logging: https://developers.cloudflare.com/ai-gateway/observability/logging/
- Vercel AI Gateway, preços: https://vercel.com/docs/ai-gateway/pricing
- Vercel AI Gateway, ZDR: https://vercel.com/docs/ai-gateway/capabilities/zdr
- Portkey Gateway (OSS): https://github.com/Portkey-AI/gateway (`https://portkey.ai/pricing` redireciona para a Palo Alto Networks)
- Helicone: https://docs.helicone.ai/gateway/overview e https://www.helicone.ai/pricing
- Bifrost: https://github.com/maximhq/bifrost
- Not Diamond: https://www.notdiamond.ai/pricing
- RouteLLM: https://github.com/lm-sys/RouteLLM
- OpenAI, preços: https://platform.openai.com/docs/pricing
- Gemini, preços: https://ai.google.dev/gemini-api/docs/pricing
- DeepSeek, preços: https://api-docs.deepseek.com/quick_start/pricing

Não verificado: preço da Martian (página 404), consumo real de RAM de Portkey e Bifrost, e latência medida de cada gateway a partir de São Paulo.
