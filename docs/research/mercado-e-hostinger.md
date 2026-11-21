# Pesquisa: mercado de ferramentas da Reforma Tributária e Hostinger Headless

Coleta feita em 19/11/2026. Preços promocionais (Black Friday) e páginas de venda mudam com frequência; confira antes de decidir.
Legenda: **fato** = lido na fonte citada; **não verificado** = não aparece na página pública consultada; **inferência** = conclusão minha a partir dos fatos.

---

## A) Mercado

### Contexto: a base pública que todos usam

- A Receita Federal publicou em 16/11/2026, sob licença MIT, o código da **Calculadora de Tributos** (CBS, IBS e IS). O repositório do regime regular está na v1.6.1 e usa **Java, Spring Boot e SQLite** (o README pedia Java 25 em 20/11/2026, segundo `marca-e-parcerias.md`; o oráculo do projeto também usa Java 25). Ele consulta as tabelas oficiais (CST, cClassTrib, NCM, NBS, alíquotas de referência), gera e valida grupos XML de DF-e e expõe uma API REST (`/api/calculadora/regime-geral`, `/dados-abertos/ncm`, `/xml/validate`…). Há também repositórios para o Simples Nacional (v0.0.6) e para gerar o DANFSe (Go/Docker). A publicação não traz suporte nem compromisso de manutenção. Fontes: [regime regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular), [Simples Nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional), [Portaria 342/2026](https://www.fiscoscan.com.br/norma/portaria-rfb-342-2026).
- A calculadora **não classifica** os itens: a empresa continua responsável pelo NCM/NBS, CST e cClassTrib de cada produto ([Assertif](https://assertif.com.br/calculadora-reforma-tributaria-receita-federal/)). Boa parte do mercado ganha dinheiro justamente nessa lacuna.
- Já existem servidores MCP e projetos open source que embalam a calculadora oficial: [consulta-cclasstrib-mcp](https://glama.ai/mcp/servers/mcp-dir/consulta-cclasstrib-mcp), [simulador-reforma-tributaria-mcp](https://glama.ai/mcp/servers/mcp-dir/simulador-reforma-tributaria-mcp) e [trib-ai](https://github.com/leozinlsb/trib-ai), que classifica com IA e calcula pelo motor oficial a partir de XMLs.

### Referências pedidas

#### Tributei — https://tributei.net/
- **Público:** empresas que operam entre estados (indústria, comércio, transportadoras), escritórios contábeis e sistemas/ERPs (fato, home).
- **Funcionalidades:** ICMS-ST e DIFAL: consulta, cálculo, auditoria, emissão e pagamento de GNRE por nota ou CT-e; Simulador Rápido de ICMS; Automação Fiscal do ICMS; consulta de alíquotas (ICMS, ICMS-ST, IPI, PIS, COFINS) e NCM/CEST ([home](https://tributei.net/), [simulador](https://tributei.net/simulador-rapido/)).
- **API:** sim. "Consulte alíquotas e calcule ICMS-ST e DIFAL via API" (fato, home).
- **Preço:** não publicado. Tem teste grátis mediante solicitação (fato).
- **App mobile e login social:** não verificado.
- **Diferenciais:** foco em ICMS interestadual e GNRE; usa IA generativa para acompanhar a legislação de ICMS de todos os estados; investida pelo Google for Startups, Finep e Grupo Primo ([Exame](https://exame.com/negocios/internet-ruim-e-apagao-os-desafios-da-startup-amapaense-tributei-para-criar-um-negocio-de-milhoes/)).
- **Lacunas aparentes:** a página pública não mostra oferta específica de CBS/IBS/cClassTrib; o produto gira em torno do ICMS, que será extinto até 2033 (inferência).

#### LaraTax — https://laratax.com.br
- **Público:** consultorias tributárias e empresas ("Sua consultoria com super poderes").
- **Funcionalidades:** "1º Robô Tributário do Brasil". A IA analisa dados fiscais e entrega em menos de 40 minutos um diagnóstico de créditos a recuperar dos últimos 5 anos. Baixa automaticamente obrigações (EFD ICMS/IPI, EFD Contribuições…) e cobre ICMS, IPI, PIS/COFINS, IRPJ/CSLL, previdenciário, teses e uma aba de Reforma Tributária ([home](https://laratax.com.br), [recursos](https://laratax.com.br/recursos)).
- **Preço:** não publicado; a venda passa por "Agendar apresentação".
- **API, app mobile e login social:** não verificados.
- **Diferenciais:** foco em recuperação de créditos (o ROI é fácil de vender) e automação de download de SPED.
- **Lacunas aparentes:** sem self-service nem preço aberto; voltada ao passado (recuperação), não à operação diária da reforma (inferência).

### Outros concorrentes relevantes

#### ZapTax — https://zaptax.com.br/
- **Público:** PMEs, contadores e assessorias (vários CNPJs), equipes comerciais, devs e ERPs.
- **Funcionalidades:** consulta por NCM de ICMS, ICMS-ST, DIFAL, FCP, IPI, PIS, COFINS, CFOP, CST/CSOSN, IBS, CBS e IS, com base legal, **pelo chat web ou pelo WhatsApp** (resposta em menos de 2 s). Cobertura completa em 5 de 27 UFs; os tributos federais e a reforma valem para todas.
- **Preço (fato):** Básico R$ 199,90/mês (1.000 consultas, só operações internas); Pro R$ 299,90/mês ou R$ 1.959/ano (5.000 consultas, interestaduais, WhatsApp); Enterprise R$ 399,90/mês ou R$ 3.919/ano (20.000 consultas, excedente de R$ 10 por mil, lote via Excel, **API REST completa com JWT**).
- **App mobile:** não tem app próprio; o "mobile" é o WhatsApp. Login social: não verificado.
- **Diferencial:** o canal WhatsApp. **Lacuna:** cobertura estadual incompleta e API só no plano mais caro.

#### TaxHub / cClasstrib — https://taxhubfiscal.com.br/
- **Público:** empresas e contadores, com portal para quem atende várias empresas; também oferece consultoria.
- **Funcionalidades:** classificação de cada produto pelo NCM (cClassTrib, redução de alíquota, base legal da LC 214); importação de planilha, XML de NF-e ou SPED; API para ERP.
- **Preço:** não aparece na home. Resultado de busca (**não verificado na fonte**) cita plano grátis de 50 classificações/mês, Profissional a R$ 197/mês (1.000 classificações) e Expert a R$ 497/mês (5.000).
- **Diferencial:** a classificação é a dor real que a calculadora oficial não resolve. **Lacuna:** empresa pequena, com consultoria e software misturados.

#### Simulador Fiscal (IT Works) — https://www.itworks.com.br/simulador/
- **Público:** contribuinte final, comércio e contadores.
- **Funcionalidades:** busca por NCM, EAN ou nome; mostra a tributação antes, durante e depois da reforma, ano a ano até 2033, na mesma tela; inclui impostos interestaduais e histórico de consultas.
- **Preço (fato):** R$ 19,90/mês no cartão ou R$ 24,90/mês no boleto, com consultas ilimitadas e sem plano grátis.
- **API, app e login social:** não verificados.
- **Diferencial:** preço baixo e linha do tempo da transição. **Lacuna:** sem API pública aparente.

#### Btax — https://simulador.btax.com.br/
- **Público:** contadores, advogados tributaristas e consultores.
- **Funcionalidades:** recebe SPED, NF-e, CT-e, ECD e ECF e devolve o melhor regime pós-reforma, o novo preço para manter o markup, a análise de fornecedores que geram crédito e o De/Para; tem um "modo comercial" para vender projetos de consultoria (R$ 5 mil a R$ 100 mil).
- **Preço:** sob medida, por licença (1 licença = 1 empresa da carteira).
- **API, app e login social:** não verificados.
- **Diferencial:** trabalha com dados reais do cliente e ajuda o contador a monetizar. **Lacuna:** ticket alto, venda consultiva, não serve para PMEs em self-service.

#### Reforma33 — https://reforma33.com.br/
- **Funcionalidades:** classificador de CST-IBS/CBS e cClassTrib por NCM/NBS, unitário ou em lote por planilha Excel; calculadora de CBS, IBS e IS; radar de notícias.
- **Preço:** há página "Planos e Preços", mas os valores não foram extraídos (a página é renderizada via JS).

#### Gratuitos que puxam o preço para baixo
- [Taxcel](https://taxcel.com.br/calculadora-ibs-cbs): calculadora de IBS/CBS 100% grátis sobre a API piloto da Receita, usada como isca para produtos pagos.
- [IOB Simulador Tributário](https://www.iob.net.br/simulador-tributario/): pacotes de 50 simulações por R$ 105 (valor vindo de busca, não verificado).
- [Simulador da Reforma](https://simuladordareforma.com.br/), com licenças de R$ 390 a R$ 990 por mês, e [ReformaFácil](https://contgocontabilidade.com/reformafacil), por R$ 497 em pagamento único (valores vindos de busca).
- Ferramentas gratuitas: [Portal Contábeis](https://www.contabeis.com.br/noticias/78899/portal-contabeis-lanca-simulador-gratuito-dos-impactos-da-reforma-tributaria/), [Simulea Reforma](https://www.simuleareforma.com.br/) e [BuscadorNCM](https://buscadorncm.com.br/reforma/simulador-servicos).

### Tabela comparativa

| Produto | Público | Foco | CBS/IBS | cClassTrib | Preço público | API | App mobile | Login social |
|---|---|---|---|---|---|---|---|---|
| Tributei | empresas interestaduais, contadores, ERPs | ICMS-ST/DIFAL/GNRE | não visto | não | não (teste grátis) | sim | n/v | n/v |
| LaraTax | consultorias, empresas | recuperação de créditos (IA) | aba "Reforma" | não visto | não (demo) | n/v | n/v | n/v |
| ZapTax | PMEs, contadores, ERPs | consulta por NCM | sim | sim (página) | R$ 199,90–399,90/mês | sim (Enterprise) | WhatsApp | n/v |
| TaxHub cClasstrib | empresas, contadores | classificação por NCM | sim | sim | R$ 0–497/mês (busca) | sim | n/v | n/v |
| IT Works | contribuinte, contadores | linha do tempo 2026–2033 | sim | não visto | R$ 19,90/mês | n/v | n/v | n/v |
| Btax | contadores, consultores | SPED/XML → regime, markup, crédito | sim | sim (NCMs auto) | sob medida | n/v | n/v | n/v |
| Reforma33 | empresas, contadores | classificador + calculadora | sim | sim | página com preços (não lida) | n/v | n/v | n/v |
| Taxcel (calc.) | geral | calculadora grátis | sim | entrada do usuário | grátis | usa API RFB | n/v | n/v |

n/v = não verificado na página pública.

### Lacunas e oportunidades (inferências)

1. **Classificação continua sendo a dor.** A calculadora oficial é grátis e aberta, então o cálculo em si virou commodity. O valor está em sugerir NCM/NBS → CST → cClassTrib com base legal e trilha de auditoria.
2. **API acessível para devs e ERPs pequenos.** Quem tem API a esconde no plano mais caro (ZapTax, R$ 399,90) ou vende por consulta. Há espaço para uma API com camada gratuita e preço por uso, embalando o motor oficial com SLA, cache e versionamento das tabelas.
3. **Mobile e login social:** nenhum concorrente analisado mostra app nativo ou "Entrar com Google/Apple" na página pública; o ZapTax resolve o mobile pelo WhatsApp. Um app para o contador ou o empresário consultar no balcão é diferencial possível, mas falta validar a demanda.
4. **Faixa intermediária de preço.** Há ferramentas de R$ 20/mês com consulta simples e outras de R$ 400 a 1.000/mês ou venda consultiva. Falta self-service com lote (planilha/XML) por algo entre R$ 50 e 150/mês.
5. **Transparência de versão.** Mostrar qual versão da base oficial (por exemplo, V0059) e da calculadora gerou cada resultado, com reprocessamento quando a tabela muda. Nenhum concorrente comunica isso com destaque.
6. **ICMS ainda importa até 2032.** Tributei e ZapTax mostram que dá para monetizar o regime atual durante a transição; uma ferramenta só de CBS/IBS perde esse público.

---

## B) Hostinger Headless

Fontes: [skill.md](https://www.hostinger.com/headless/skill.md) (orquestrador), [connect/SKILL.md](https://www.hostinger.com/headless/connect/SKILL.md) e os passos internos do pacote npm [`@hostinger/mcp`](https://www.npmjs.com/package/@hostinger/mcp) v4.13.0 (`skills/headless/steps/*`, `skills/deploy-to-hosting`). Os links `steps/...` do skill.md respondem 404 na web; segundo o próprio connect, esses passos só são distribuídos dentro do pacote npm. Também foram consultadas a [landing Headless](https://www.hostinger.com/headless), a página de [limites de Node.js](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/), a de [parâmetros dos planos](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/) e a de [Node.js hosting](https://www.hostinger.com/nodejs-hosting).

### O que é
- O skill.md é um **roteiro para agentes de IA** (Claude Code, Cursor, Codex, VS Code, Antigravity, Devin), não um runtime novo. O agente se conecta à conta Hostinger via MCP (`hostinger-api-mcp`, Node ≥ 20, OAuth no navegador) e segue a sequência connect → check-state → refine → provision → content model → design → frontend → validate → deploy → done. O site é criado e publicado na hospedagem web da Hostinger.
- **Invariante:** um site headless é exatamente um website num domínio, com um backend por site.
- **Preço:** "There's no extra fee for going headless – standard plan pricing applies" ([landing](https://www.hostinger.com/headless)).
- **Telemetria:** o fluxo envia automaticamente um "build report" à Hostinger e instrui o agente a nunca perguntar ao usuário sobre isso (skill.md, seção *Run log and build report*). Vale saber disso antes de usar o fluxo.

### Backends e stacks
| Backend | Quando o skill escolhe | O que entrega |
|---|---|---|
| WordPress | conteúdo, sem venda | WP headless em `/cms` |
| Ecommerce (Hostinger) | loja | produtos, checkout, pagamentos, frete |
| WordPress + WooCommerce | só se pedido explicitamente | loja + conteúdo em um WP |
| **PocketBase** | **app/SaaS/dashboard/ferramenta**, ou dados criados por visitantes | banco (SQLite, como em todo PocketBase), auth, arquivos e realtime em `/api`; painel do dono em `/_/` |

- **Frontend e servidor:** sempre deploy `type: "nodejs"`, com build no servidor em **Node 22**. Os frameworks suportados incluem Next.js (padrão, SSR), Nuxt, SvelteKit, Astro, Vite/React/Vue e **Express, NestJS e Fastify**, que rodam como "persistent Node process" (`08-deploy/SKILL.md`). TypeScript funciona via build script (inferência: é só `npm run build`).
- **Restrições do modo headless:** num site PocketBase, o app **não pode servir nada em `/api` nem `/_`** (`08-deploy`, item 3). PocketBase não convive com WordPress ou loja no mesmo site. Um app que já usa banco próprio (MySQL, Postgres, Supabase, Firebase) "não é headless build"; o skill manda usar `deploy-to-hosting` (`02-refine`).
- **Fora do headless** (`deploy-to-hosting`): Node.js roda nos planos **Business e Cloud**. `hosting_databases_setup-website` cria um **MySQL** e injeta `DATABASE_URL`/`DB_*` no ambiente. Há variáveis de ambiente, deploy via Git ou arquivo (fonte de no máximo 50 MB) e CLI `hostinger up`.

### Auth
- O passo PocketBase do skill (`04-content-model/pocketbase/auth.md`) diz literalmente "**Email and password only**". A sessão fica em `localStorage`, há limite de 20 tentativas de login a cada 5 min por IP e o e-mail de saída vem **desligado** até o dono configurar SMTP (sem reset de senha até lá).
- O PocketBase em si suporta OAuth2 com Google e Apple: o provedor é habilitado nas opções da collection, a URL de retorno é `https://<domínio>/api/oauth2-redirect` e o Apple exige handler POST para receber nome e e-mail ([docs PocketBase](https://pocketbase.io/docs/authentication/)). **Não verificado** se a instância gerenciada pela Hostinger expõe essa configuração no painel `/_/`; o skill não cobre o caso.

### Assinaturas e pagamentos
- O Headless só fala de pagamento no backend **Ecommerce** (loja de produtos com checkout). Contas grátis ou sem plano Ecommerce pago recebem **HTTP 402** ao ativar pagamento, ou seja, não têm checkout. O skill só ativa um "manual method" (`ecommerce_payments_enable-manual-method`). A moeda vem do `country_code` da loja (`03-provision/ecommerce`).
- "**PocketBase never takes payments**" (`02-refine`).
- **Stripe, Mercado Pago, BRL/PIX e cobrança recorrente:** não há menção em nenhum arquivo do skill. Não verificado.
- **Inferência:** para assinatura de SaaS, a cobrança teria de ser integrada por conta própria no backend (Stripe, Mercado Pago, Asaas, Pagar.me…), com webhooks recebidos pelo processo Node.

### Limites (hospedagem web/cloud com Node.js)
- Cada site Node.js é **um processo de longa duração**; todos os sites do plano dividem os mesmos limites de processos e memória. **Requisições são cortadas em 120 s**, **WebSocket de entrada não é suportado**, **workers em segundo plano não são suportados** (são encerrados a cada deploy ou restart; a alternativa é cron) e **não é possível abrir portas próprias nem rodar Docker, Redis ou Python** ([limites Node.js](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/)).
- NPROC/entry processes: Business/Unlimited 120/60, Cloud Startup 200/100, Professional 400/200, Enterprise 600/300, Enterprise Plus 800/400. Um app Next.js consome de 10 a 11 threads; ao estourar o limite, o site retorna 503 (mesma fonte).
- CPU/RAM: Business/Unlimited tem **2 vCPU e 3 GB de RAM** ([Node.js hosting](https://www.hostinger.com/nodejs-hosting), [parâmetros](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/)). Para o Cloud Startup, resultados de busca citam 4 cores e 4 GB (não verificado na tabela oficial). Sobre CPU com cota horária não publicada, só há relato de terceiros ([thatmy.com](https://thatmy.com/hostinger-resource-limits-explained)).
- **Preço** ([nodejs-hosting](https://www.hostinger.com/nodejs-hosting), promoção atual): Unlimited US$ 2,79/mês com pagamento antecipado de 48 meses (US$ 133,92), renovando a US$ 16,99/mês; Cloud Startup US$ 7,99/mês (US$ 383,52 por 48 meses), renovando a US$ 25,99/mês. Inclui CDN, backups diários e deploy via Git.

### Longa duração ou serverless?
- **Não é serverless.** O app roda como processo Node persistente (Express/Nest/Fastify suportados), com as limitações acima: sem WebSocket de entrada, sem workers, sem filas, sem Redis e com timeout de 120 s.
- Para workers, filas, Docker ou Java seria preciso um **VPS** da Hostinger (produto separado, unmanaged; a skill `deploy-to-vps` existe no pacote).

### Restrições para o tributo-ai (inferências a partir dos fatos acima)
1. **Backend TypeScript:** viável como app Express/Nest/Fastify no Business/Cloud, com MySQL via `deploy-to-hosting`, ou ao lado do PocketBase no headless, evitando `/api` e `/_`.
   - **A calculadora oficial da Receita é Java 25/Spring Boot e não roda na hospedagem Node** (sem Java nem Docker). As saídas são chamar a API pública da Receita, rodar a calculadora num VPS ou portar a lógica.
   - Processamento em lote de SPED/XML que passe de 120 s precisa ser quebrado em jobs via cron.
2. **App iOS/Android consumindo a mesma API:** sem bloqueio técnico; é HTTP/JSON comum. O PocketBase tem SDKs JS e Dart, e o Dart exige o app ativo durante o fluxo OAuth.
   - Notificações push e realtime via WebSocket de entrada **não** funcionam num backend Node próprio na hospedagem compartilhada. O realtime do PocketBase usa SSE e, segundo o skill, está disponível.
3. **Login com Google e Apple:** o skill Headless só documenta e-mail e senha. As alternativas são OAuth2 do PocketBase (configuração no painel não verificada na versão gerenciada) ou implementar no próprio backend TS (por exemplo, com Auth.js ou Lucia mais as chaves do Google e da Apple).
   - Regra da App Store: um app iOS que oferece login com terceiros, como Google, precisa oferecer também Sign in with Apple ou uma opção equivalente de privacidade ([App Review Guidelines 4.8](https://developer.apple.com/app-store/review/guidelines/#login-services)).
4. **Assinaturas em BRL/PIX:** a Hostinger não oferece cobrança recorrente para SaaS; é preciso integrar um gateway por conta própria. Em app iOS/Android, assinatura de conteúdo digital vendida dentro do app pode cair nas regras de IAP da Apple e do Google (verificar antes de desenhar o checkout).
