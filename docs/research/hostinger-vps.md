# Pesquisa: Hostinger VPS, automação por IA e viabilidade de rodar a calculadora RTC

Data da coleta: 2026-11-19. Os preços são os da **promoção de Black Friday** exibida nessa data e mudam com frequência. Complementa [receita-federal.md](receita-federal.md) e [mercado-e-hostinger.md](mercado-e-hostinger.md).

Legenda: **[fato]** está na fonte citada, **[medido]** foi medido localmente nesta pesquisa, **[estimativa]** é inferência minha.

## A) Planos KVM

Fontes: [vps-hosting (USD)](https://www.hostinger.com/vps-hosting), [servidor-vps (BRL)](https://www.hostinger.com/br/servidor-vps), [Brazil VPS](https://www.hostinger.com/vps/servers/brazil).

| Plano | vCPU | RAM | NVMe | Banda | Promo USD (24 meses) | Renovação USD | Promo BRL (24 meses) | Renovação BRL |
|---|---|---|---|---|---|---|---|---|
| KVM 1 | 1 | 4 GB | 50 GB | 4 TB | US$ 6,49/mês (US$ 155,76) | US$ 11,99/mês | R$ 29,99/mês (R$ 719,76) | R$ 59,99/mês |
| KVM 2 | 2 | 8 GB | 100 GB | 8 TB | US$ 8,79/mês (US$ 210,96) | US$ 14,99/mês | R$ 42,99/mês (R$ 1.031,76) | R$ 77,99/mês |
| KVM 4 | 4 | 16 GB | 200 GB | 16 TB | US$ 12,99/mês (US$ 311,76) | US$ 28,99/mês | R$ 59,99/mês (R$ 1.439,76) | R$ 149,99/mês |
| KVM 8 | 8 | 32 GB | 400 GB | 32 TB | US$ 25,99/mês (US$ 623,76) | US$ 49,99/mês | R$ 119,99/mês (R$ 2.879,76) | R$ 259,99/mês |

- **[fato]** Os preços promocionais exigem pagamento antecipado de 24 meses. Em BRL, o total pode ser parcelado em até 12 vezes. A renovação é "pelo mesmo período". Há 30 dias de reembolso.
- **Região:** **[fato]** há datacenter de VPS em **São Paulo** ([changelog](https://www.hostinger.com/changelog/new-data-center-location-in-brazil), [blog: tier-3, 800 racks](https://www.hostinger.com/blog/brazilian-vps-data-center/), [server locations](https://www.hostinger.com/support/1583267-where-are-hostinger-servers-located/)). A região é escolhida no setup. Para trocar depois é preciso reinstalar o VPS, o que **apaga dados, backups e snapshots**.
- **Latência:** a Hostinger não publica números. **[estimativa]** De São Paulo para usuários do Sudeste, a latência fica em poucas dezenas de ms; ainda falta medir com `ping`/`mtr` depois da contratação.
- **Backups e snapshots:** **[fato]** os backups automáticos semanais são gratuitos. Há **um snapshot manual** por VPS, e criar um novo sobrescreve o anterior (descrição de `vps_snapshots_create` no [README do MCP](https://github.com/hostinger/api-mcp-server)). **Não verificado:** o preço do add-on de backup diário.
- **Segurança:** **[fato]** firewall gerenciável pelo painel e pela API, proteção DDoS, scanner de malware Monarx e IP dedicado ([vps-hosting FAQ](https://www.hostinger.com/vps-hosting)).
- **Templates:** **[fato]** há templates de SO e de apps, entre eles Docker, **Coolify**, **Dokploy**, CloudPanel, cPanel e AdminBolt ([vps-hosting](https://www.hostinger.com/vps-hosting), [Coolify](https://www.hostinger.com/vps/coolify-hosting), [Dokploy](https://www.hostinger.com/vps/dokploy-hosting), [Docker](https://www.hostinger.com/vps/docker-hosting)). **Não confirmei** o template de n8n na página raspada, embora a Hostinger costume anunciá-lo.
- **Docker Compose:** **[fato]** o **Docker Manager** do hPanel faz deploy de projetos Compose a partir de GitHub/GitLab ou URL e tem um Traefik embutido que roteia vários domínios por labels ([Docker VPS FAQ](https://www.hostinger.com/vps/docker-hosting)). O VPS é unmanaged e dá acesso root, então também dá para rodar `docker compose` à mão.

## B) Automação por IA (API pública e MCP oficial)

Fontes: [developers.hostinger.com](https://developers.hostinger.com/), [docs llms.txt](https://docs.hostinger.com/llms.txt), [hostinger/api-mcp-server](https://github.com/hostinger/api-mcp-server) (pacote npm `@hostinger/mcp`, binário `hostinger-api-mcp`).

- **[fato]** Existe API REST pública e um **servidor MCP oficial**. Ele pode ser usado hospedado (`claude mcp add --transport http hostinger https://mcp.hostinger.com`, com OAuth no navegador) ou localmente via npm, com `HOSTINGER_API_TOKEN` (o token dispensa o OAuth).
- **[fato]** Ferramentas de VPS no MCP:
  - Ciclo de vida: `vps_virtual-machines_purchase` (compra + setup), `_setup`, `_recreate`, `_start/_stop/_restart`, `_set-hostname`, `_set-root-password`, `_set-nameservers` e `_metrics`.
  - Templates: `vps_templates_list/get`. Pós-instalação: `vps_post…` (scripts).
  - SSH: `vps_ssh-keys_*`, `vps_public…` e `vps_virtual-machines_attached-public-keys`.
  - **Docker Compose:** `vps_docker_create`, que faz deploy a partir do conteúdo de um `docker-compose.yaml` ou de uma URL. Uma URL de repositório GitHub é resolvida para o `docker-compose.yaml` da branch `master`. Também há `_list/_get/_logs/_start/_stop/_restart/_update/_delete`.
  - **Firewall:** `vps_firewall_create/update/replace/sync/activate/deactivate/delete`.
  - **Snapshots e backups:** `vps_snapshots_create/get/restore/delete` e `vps_backups_list/restore`.
  - Outros: recovery mode, PTR e Monarx.
- **[fato]** Fora do VPS, o MCP também cobre DNS (`dns_records_*`, `dns_snapshots_*`), domínios (disponibilidade, compra, WHOIS, transferência, forwarding) e billing (`billing_catalog_list`, `billing_orders_create-purchase`, métodos de pagamento, assinaturas).
- **[fato]** Compras usam o **método de pagamento padrão** da conta. Se a API responder `202`, o pagamento ainda está em processamento e o setup precisa ser concluído no hPanel.

**Um agente consegue fazer o ciclo completo?** **[estimativa]** Sim, depois que a conta existe:

1. Listar o catálogo.
2. Comprar o KVM em São Paulo.
3. Fazer o setup com template Docker e chave SSH.
4. Configurar o firewall.
5. Criar os registros DNS, se o domínio estiver na Hostinger.
6. Subir o Compose por `vps_docker_create` ou por SSH.
7. Tirar um snapshot.

Continua exigindo uma pessoa:

- criar a conta, cadastrar o cartão ou PIX e passar por eventual verificação antifraude;
- aprovar o OAuth ou gerar o API token no hPanel;
- **autorizar explicitamente cada compra**, porque a API cobra direto do método padrão;
- configurar o DNS em outro registrador, como o registro.br para `.com.br` (a API não alcança);
- guardar segredos (token, senha root, `.env`).

A chave SSH o próprio agente pode gerar e cadastrar via API.

**Docker Manager/MCP vs. Coolify/Dokploy:**

| | `vps_docker_create` / Docker Manager | Coolify ou Dokploy no VPS |
|---|---|---|
| Deploy | Compose por URL ou conteúdo, acionado pelo agente ou pelo painel | **git push** com webhook, builds, rollback, previews de PR |
| TLS e domínios | Traefik embutido por labels | Traefik/Caddy com Let's Encrypt automático |
| Banco e backups | Por conta própria | Postgres "one-click" com backup agendado para S3 (Coolify) |
| Custo de RAM | ~0 extra | **[estimativa]** 0,5–1 GB (painel, Postgres e Redis próprios). O Coolify pede no mínimo 2 vCPU, 2 GB e 30 GB ([Hostinger Coolify FAQ](https://www.hostinger.com/vps/coolify-hosting)) |
| Ressalva | Repositório privado e branch diferente de `master` **não verificados** | O build roda no próprio VPS e disputa CPU e RAM com a aplicação |

## C) Viabilidade: calculadora + backend Node + Postgres + frontend em um VPS

| Componente | RAM | Base |
|---|---|---|
| Calculadora RTC (Java 21, flags enxutas) | **~380–410 MB** | **[medido]**, ver D |
| Backend TypeScript/Node | 100–200 MB | [estimativa] |
| Postgres (shared_buffers modesto) | 100–250 MB | [estimativa] |
| Frontend (Next.js SSR; estático via Caddy fica em ~20 MB) | 100–200 MB | [estimativa] |
| SO + Docker + Traefik | 300–400 MB | [estimativa] |
| Coolify/Dokploy (opcional) | 500–1000 MB | [estimativa] |
| **Total** | **~1,2–1,5 GB sem painel; ~2–2,5 GB com painel** | |

- **KVM 1 (1 vCPU, 4 GB):** a memória cabe, mas a CPU fica apertada. Com uma vCPU, o build no servidor (Maven e Node) e o pico de carga competem entre si, e o Coolify oficialmente pede 2 vCPU. Só serve para um MVP sem painel e com imagens buildadas fora (CI/GHCR).
- **Recomendação: KVM 2 (2 vCPU, 8 GB, 100 GB NVMe), em São Paulo**: R$ 42,99/mês na promoção de 24 meses, com renovação a R$ 77,99/mês. Comporta a stack inteira mais Coolify ou Dokploy com mais de 5 GB livres. Fazer upgrade de plano depois é possível ([upgrade](https://support.hostinger.com/en/articles/1583229-how-to-upgrade-a-vps-server)).

## D) Medição de memória da calculadora

**[medido]** Clone de `calculadora-rtc-regime-regular` (commit HEAD de 2026-11-19) em `/tmp/rtc-medicao`.

- Build com `./mvnw flyway:migrate` + `package -DskipTests` usando OpenJDK 21.0.11 (Microsoft). O JAR tem 97 MB e o SQLite, 5,5 MB. Foi preciso criar `calculadora/db/` antes do migrate, porque o README não menciona isso.
- Execução: `java -jar` com perfil `offline`.
- Carga: `POST /api/calculadora/observabilidade/regime-geral` com o payload de 4 itens de `docs/exemplos.md`, 2000 requisições com 16 concorrentes (`xargs -P16 curl`).
- RSS medido por `ps`.
- Ambiente: macOS arm64, 12 cores, 24 GB. O Docker estava parado e não o iniciei.

| Configuração JVM | Startup | RSS ociosa | RSS pico / após a carga | Vazão |
|---|---|---|---|---|
| Padrão (heap = 1/4 de 24 GB) | 4,4 s | 543 MB | 647 MB | ~490 req/s |
| `-Xmx256m -Xss512k -XX:+UseSerialGC -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=64m -XX:TieredStopAtLevel=1` | 5,5 s | 381 MB | **412 MB** | ~640 req/s |
| Igual, com `-Xmx128m -XX:ReservedCodeCacheSize=48m -XX:CICompilerCount=1` | 6,0 s | 356 MB | 376 MB | ~540 req/s |

- Não houve `OutOfMemoryError` em nenhuma execução.
- O piso de cerca de 350 MB não vem do heap: vem de metaspace, code cache e threads. Spring Boot, Hibernate, Flyway, OpenTelemetry e Springdoc carregam muitas classes.
- **[fato]** O `pom.xml` não tem perfil GraalVM/native. Uma imagem nativa (estimada em 80–150 MB) exigiria trabalho próprio com reflection hints de Hibernate e JEXL.
- Ressalvas:
  - A vazão foi medida no Mac, com cliente e servidor na mesma máquina. Numa vCPU de VPS deve ser bem menor.
  - Num Linux em container, a RSS deve ficar parecida. **[estimativa]** Convém fixar `-Xmx` e/ou `-XX:MaxRAMPercentage` e um `mem_limit` de cerca de 512 MB no Compose.

**Conclusão sobre portar para TypeScript por causa de memória:** **não vale a pena**. Um processo Node equivalente usaria cerca de 100–150 MB **[estimativa]**, economizando uns 250–300 MB num VPS de 8 GB. Os motivos para portar continuam sendo outros: um único runtime, edge/serverless e a ausência de JVM no deploy. O custo é recriar e validar a equivalência de cálculo, conforme [receita-federal.md](receita-federal.md).

## Não verificado

- Preço do backup diário.
- Template de n8n.
- Se `vps_docker_create` aceita repositório privado ou branch diferente de `master`.
- Latência real a partir de São Paulo.
- Limites de rate da API.
- Se a compra pela API dispara verificação adicional.
