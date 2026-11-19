# Pesquisa: soluções públicas da Receita Federal para um SaaS tributário

Data do levantamento: 19/11/2026. Fatos sobre o código foram verificados em clones locais (`git clone --depth 50`) dos repositórios oficiais. Itens marcados **[inferência]** são avaliação minha, não fato documentado.

---

## 1. Conversa do ChatGPT (link compartilhado)

**Acesso:** consegui ler a conversa. A página HTML exige JS, mas `https://chatgpt.com/backend-api/share/6aff3ab7-9170-83e9-851d-bc9537857c2a` devolveu o JSON completo (título "Solução SaaS Tributária", 4 perguntas do usuário).

Perguntas do usuário, em ordem:
1. Que tipo de SaaS dá para oferecer sobre os projetos de `github.com/ReceitaFederal`.
2. Se dá para construir tudo no ChatGPT Pages.
3. Se dá para reconstruir em Go ou em algo que o ChatGPT Sites aceite.
4. Quais funcionalidades e serviços dá para entregar, organizados e numerados.

O que o ChatGPT respondeu:
- **Repositórios citados:** só os três da org oficial: `calculadora-rtc-regime-regular` (Java/Spring, CBS/IBS/IS), `calculadora-rtc-simples-nacional` (Java/Spring) e `calculadora-rtc-gerador-danfse` (Go). Disse que os três são MIT. Também citou `github.com/M-its/taxsim`, que não tem relação com a Receita.
- **Ideias de SaaS:** simulador da Reforma, API tributária como serviço, auditor fiscal com IA, gestão/conferência de NFS-e, precificação, plataforma de testes fiscais e assistente com IA. A ideia escolhida foi o **"FiscalCheck"**: a pessoa envia um XML de NF-e, o sistema recalcula CBS/IBS e gera um relatório de divergências com fundamentação legal.
- **Arquitetura:** primeiro sugeriu o front no ChatGPT Sites mais uma API Java externa. Depois sugeriu **portar o motor para TypeScript**, com precisão decimal explícita e o Java oficial como "oráculo" de testes de equivalência, e usar o DANFSe em **Go→WASM**, porque o repositório já tem um build `GOOS=js GOARCH=wasm`.
- **Roadmap proposto:** (1) MVP com calculadora CBS/IBS do regime regular, consulta NCM/NBS/CST/cClassTrib, validação de XML, auditoria de NF-e e multiempresa; (2) Simples Nacional, DANFSe, lote, API comercial e cobrança; (3) IA, monitoramento normativo, ERPs e white label.
- **Ressalva:** o ChatGPT observou corretamente que a calculadora "não substitui os sistemas autorizadores nem faz a apuração".

---

## 2. Repositórios oficiais da Receita Federal no GitHub

A org `ReceitaFederal` (tipo Organization, criada em 2020-10-21) tem **exatamente 3 repositórios públicos**, conforme `gh api orgs/ReceitaFederal/repos`: https://github.com/ReceitaFederal

**Contexto legal da publicação:**
- A publicação foi autorizada pela **Portaria Cotec nº 342, de 12/11/2026** (DOU de 13/11/2026) e anunciada em 16/11/2026. A licença MIT tem base no art. 7º da Portaria Cotec nº 301/2026. Fontes: https://www.fiscoscan.com.br/norma/portaria-rfb-342-2026, https://spedy.com.br/blog/calculadora-de-tributos-no-github
- O **art. 6º** diz que a publicação **não implica suporte técnico ao público externo nem compromisso de manutenção evolutiva ou corretiva**, e não valida usos de terceiros. Fonte: as mesmas acima.
- A governança é **RFB + SERPRO**. Externos só leem, abrem Issues e participam das Discussions; a decisão do que entra é interna. Fonte: `GOVERNANCE.md` de cada repositório, por exemplo https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/GOVERNANCE.md
- A calculadora não é nova. Desde 18/07/2025 existe um simulador online e um pacote offline para baixar, e só o código-fonte virou público agora. Fonte: https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2025/julho/receita-federal-libera-ferramenta-oficial-de-calculo-da-reforma-tributaria-sobre-o-consumo

### Licença (vale para os 3)

Os três usam **MIT License, "Copyright (c) 2026 Receita Federal do Brasil"**, conforme o arquivo `LICENSE` de cada repositório. A MIT **permite uso comercial, SaaS, modificação, derivação e sublicenciamento**. A única obrigação é manter o aviso de copyright e a licença nas cópias e nas partes substanciais. Isso vale para um port em TypeScript, que é obra derivada. Fonte: https://choosealicense.com/licenses/mit/

As dependências relevantes também são permissivas:
- Os dois repositórios Java usam Spring Boot e Apache Commons JEXL (Apache-2.0).
- O DANFSe usa `github.com/carlos7ags/folio`, que é **Apache-2.0** (https://github.com/carlos7ags/folio).
- **[inferência]** Não há risco de copyleft. O risco jurídico real fica na responsabilidade pelo cálculo, porque não há garantia oficial (art. 6º), e não na licença.

### 2.1 `calculadora-rtc-regime-regular`

- **URL:** https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
- **O que faz:** é uma API REST que calcula **CBS, IBS e Imposto Seletivo** (LC 214/2025) no regime geral. Também consulta as tabelas oficiais e **gera e valida os grupos de tributação dos DF-e** (`README.md`). Endpoints principais, com base `/api/calculadora`:
  - `POST /regime-geral`: cálculo que falha no primeiro erro.
  - `POST /observabilidade/regime-geral`: cálculo com erros reportados por item.
  - `POST /base-calculo/base-calculo-unificada` e `…-nfse`.
  - `POST /xml/generate?tipo=nfe` e `POST /xml/validate` (validação contra XSD).
  - `GET /dados-abertos/...`: CST, cClassTrib, fundamentações legais, NCM, NBS e alíquotas de União, UF e município.
- **Cobertura funcional** (`ROADMAP.md`, Release 15, out/2026): alíquotas próprias, de referência e uniformes; reduções; compatibilidade de NCM/NBS com os anexos da LC 214; compras governamentais; local da operação na NFS-e; pedágio; **split payment simplificado**; indicadores de crédito e crédito presumido; memória de cálculo; geração e validação de XML para NF-e, NFC-e, NFS-e, CT-e, CT-e simplificado, BP-e, BP-e TM e NF3e (pastas em `src/main/resources/xml/`, com 129 arquivos `.xsd`).
- **Roadmap:**
  - Release 16: ZFM, Imposto Seletivo completo, cashback, integração com o PGDAS-D.
  - 2027: monofásico de combustíveis, códigos ANP e Anvisa, benefícios ligados à qualificação dos sujeitos da operação.
  - Em avaliação: IA generativa apenas explicativa.
  - **Limite declarado:** "não substitui os sistemas de autorização de DF-e nem realiza a apuração assistida".
- **Stack:**
  - Java 21, **Spring Boot 3.5.16**, Spring Data JPA com **SQLite** somente leitura (`mode=ro`), Flyway, Caffeine (cache), Springdoc/OpenAPI, Micrometer/Prometheus e OpenTelemetry, conforme `pom.xml` e o `README.md`.
  - **Não é Quarkus.** Não usa threads virtuais aqui; elas aparecem no Simples.
  - A segurança é `anyRequest().permitAll()` (`src/main/java/br/gov/serpro/rtc/config/security/WebSecurityConfig.java`), ou seja, **sem autenticação**: quem hospeda precisa colocar uma camada de autenticação na frente.
- **Arquitetura e recursos:**
  - Um processo JVM com um arquivo SQLite local e cache em memória. Não depende de nenhum serviço externo (ADR004 e ADR008 em `docs/adr/`).
  - A política numérica usa `BigDecimal` com **8 casas internas e `HALF_EVEN`**, centralizada em `ArredondamentoUtils` (ADR003).
  - **As fórmulas ficam no banco como expressões JEXL**, nas colunas `TRTR_EXPRESSAO_ALIQUOTA`, `…_BASE_CALCULO`, `…_TRIBUTO_CALCULADO` e outras (ADR001). Na prática são aritmética simples, por exemplo `baseCalculo*aliquotaEfetiva`, `aliquota*(1-percentualReducao)` e `baseCalculo*aliquotaAdValorem+quantidade*aliquotaAdRem`, conforme `flyway/sql/manutencao/V0011__*.sql`.
  - **[inferência]** O consumo é típico de uma app Spring pequena: centenas de MB de RAM e nenhum banco externo. Não fiz medição.
- **Tamanho:** cerca de 32,4 mil linhas de Java em `src/main`, 157 arquivos de teste e 120 fixtures JSON/XML de teste.
- **Dependência de bases oficiais:**
  - O banco é gerado por **Flyway** a partir de `flyway/sql`, com uma baseline `B0001` (36 tabelas) mais as migrações **V0002 a V0059**.
  - Essas migrações trazem: tabela cClassTrib do portal (várias versões), NCM e NBS aplicáveis ao IS, alíquotas fixas e uniformes setoriais, indicador de operação, lista da LC 116, atores, e o catálogo de atividades e a parametrização do Simples Nacional (V0049 a V0051).
  - A aplicação **não inicia sem esse banco** (README, passo 3).
- **Defasagem do GitHub:**
  - O GitHub está na **1.6.1 / DB V0059**.
  - A instalação online `piloto-cbs` responde `versaoApp 1.7.2`, `versaoDb V0073`, `dataVersaoDb 2026-11-09` ("IT 2025.002 v.1.71, publicada em 30/10/2026").
  - Fonte: `GET https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora/dados-abertos/versao`, testado em 19/11/2026.
  - **O código público está atrás da produção.** Os mirrors comunitários que baixam o pacote offline oficial, como https://github.com/nfe/rtc-calculadora-offline, tendem a estar mais atualizados.
- **Atividade:** 8 commits, todos entre 2026-10-13 e 2026-10-22. Release `1.6.1` em 2026-10-27. 770 estrelas, 199 forks, 12 issues abertas, Discussions ativas (fonte: `gh api repos/ReceitaFederal/calculadora-rtc-regime-regular`).
- **API pública online:** os endpoints `dados-abertos` respondem **sem autenticação** em `piloto-cbs.tributos.gov.br`. Testei `aliquota-uniao`, `situacoes-tributarias/cbs-ibs` e `ncm?ncm=22030000`, e todos retornaram HTTP 200. Segundo a pesquisa, **não há API de cálculo remoto oficial hospedada para terceiros**: o cálculo é feito pelo componente local. Fonte: https://github.com/nfe/rtc-calculadora-offline e a matéria do gov.br acima. Não verifiquei por conta própria se `POST /regime-geral` online aceita chamadas externas.
- **Port para TypeScript/Node:** dificuldade **média-alta** **[inferência]**.
  - **Fácil:** as fórmulas são dados (JEXL aritmético). Dá para avaliá-las com um parser pequeno e `decimal.js` configurado com 8 casas e `ROUND_HALF_EVEN`. As tabelas também podem ser reaproveitadas tal como estão: os SQL do Flyway rodam em SQLite, D1 ou Postgres.
  - **Trabalhoso:** são cerca de 32 mil linhas de regras e validações (códigos de erro `REG-xxx`), geração de XML via JAXB (é preciso trocar por uma lib XML ou XSD em JS; validação XSD em Node exige `libxmljs2` ou `xmllint-wasm`) e serialização/arredondamento por tipo (moeda, alíquota, quantidade).
  - **Teste:** os 120 fixtures e os testes de integração servem de oráculo de equivalência.
  - **Custo contínuo:** cada nova release do RFB precisa ser reportada para o port, e as migrações V00xx exigem só reaplicação. Alternativa barata: rodar o JAR oficial num container e consumi-lo pelo Node.

### 2.2 `calculadora-rtc-simples-nacional`

- **URL:** https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional
- **O que faz:** API REST de CBS e IBS para optantes do Simples Nacional, em NFS-e, NF-e e NFC-e, inclusive para quem opta pelo regime regular do IBS/CBS. Os percentuais vêm pré-carregados por anexo e ano, **apenas para a 1ª faixa** (`ROADMAP.md`). Endpoints:
  - `POST /calculadora/observabilidade/simples-nacional`
  - `GET /calculadora/simples-nacional/atividades?data=`
  - `GET /versao` e `GET /versao/status` (`README.md`)
- **Limite importante:** **não calcula a alíquota efetiva pelo RBT12**, que continua no PGDAS-D. As alíquotas efetivas vão chegar via PGDAS-D → TAB Mestre → MDD → banco centralizado. Na Release 16 haverá consulta **autenticada** no "Receita Integra" (`ROADMAP.md`).
- **Stack:** a mesma do regime regular, Java 21, Spring Boot 3.5.16 e SQLite somente leitura, com `threads.virtual.enabled: true`, porta 8082 e Tomcat com até 250 threads (`src/main/resources/application-offline.yml`). Não tem JEXL. Tem cerca de 5,85 mil linhas de Java e 9 arquivos de teste.
- **Dependência de base:**
  - **Este repositório não tem pasta `flyway/`.** O README manda copiar a pasta de "calculadora-rtc-simples-nacional.git", ou seja, de si mesmo, o que parece um erro de documentação. As tabelas do Simples estão no Flyway do **regime-regular** (V0047 a V0051), então **[inferência]** o banco é gerado a partir de lá.
  - O yml aceita `DB_DOWNLOAD_URL` e consulta a versão online em `piloto-cbs`.
- **Atividade:** 5 commits (2026-10-13 a 2026-10-27), release `0.0.6` (2026-10-27), 582 estrelas, 146 forks, 6 issues.
- **Port para TS:** dificuldade **baixa-média** **[inferência]**. É pequeno e depende do mesmo banco. O valor só fica completo quando houver alíquota efetiva (Release 16), que exige acesso autenticado do contribuinte.

### 2.3 `calculadora-rtc-gerador-danfse`

- **URL:** https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse
- **O que faz:** serviço HTTP que recebe o XML de uma NFS-e e devolve o **DANFSe em PDF**, por `POST /api/danfse?stc=0|1|2&canhoto=true|false`. O limite de XML é de 5 MiB, configurável até 32 MiB. Tem health checks em `/health/live` e `/health/ready` e Swagger (`README.md`). Segue a NT 008 SE/CGNFS-e (`docs/nt-008-se-cgnfse-danfse-20260714-v1-02.pdf`). O roadmap declara: "não há novas funcionalidades previstas" e "não substitui emissão/autorização" (`ROADMAP.md`).
- **Stack:**
  - Go 1.27, Echo v5, `folio` (PDF, Apache-2.0), OpenTelemetry opt-in e Swagger (`go.mod`).
  - O Dockerfile tem estágio de build e roda em Alpine (`Dockerfile`).
  - Há um **build WASM pronto**: `task build-wasm`, que faz `GOOS=js GOARCH=wasm` de `./cmd/danfse-wasm` (`Taskfile.yml`).
  - Os logs não registram XML, PDF nem IDs fiscais (README).
- **Recursos:** é um binário Go estático e stateless, sem banco. A tabela de localidades é gerada no código (`cmd/gen-localidades`). Tem cerca de 20,2 mil linhas de Go, contando código gerado.
- **Atividade:** 3 commits (2026-10-13 a 2026-10-22), release `1.0.0` (2026-10-27), 466 estrelas, 133 forks, 13 issues.
- **Port para TS:** **desnecessário** **[inferência]**. Dá para usar o WASM no browser ou no Node, ou rodar o container como está.

---

## 3. Outras soluções oficiais relacionadas (fora do GitHub da RFB)

| Solução | Órgão | O que é | Acesso | Fonte |
|---|---|---|---|---|
| Simulador e componente offline da Calculadora | RFB/SERPRO | Simulador web e pacote para download (`/download/url?platform=default`) | Público | https://github.com/nfe/rtc-calculadora-offline, https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2025/julho/receita-federal-libera-ferramenta-oficial-de-calculo-da-reforma-tributaria-sobre-o-consumo |
| `dados-abertos` da Calculadora online | RFB | Alíquotas, CST/cClassTrib, NCM, NBS em JSON | Público, sem autenticação (testado) | `https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora/dados-abertos/...` |
| Portal Conformidade Fácil: API de consulta (classTrib, credPresumido, anexos, indOper) | SVRS/SEFAZ-RS (ENCAT) | Tabelas CST/cClassTrib iguais às usadas pelo autorizador | Gratuito, **mTLS com certificado ICP-Brasil**, uso de cerca de 1 GET por dia | https://dfe-portal.svrs.rs.gov.br/Cff/Servicos, https://www.projetoacbr.com.br/forum/topic/86645-disponibilizada-api-de-consulta-ao-conformidade-f%C3%A1cil/ |
| Plataforma Pública do Split Payment: manual e Swagger | RFB/CGIBS | Especificação para PSPs e operadores de pagamento (Ato Conjunto RFB/CGIBS nº 2, jun/2026) | Documentos públicos; **não está no GitHub** | https://arquivos.receitafederal.gov.br/index.php/s/XpK36co3AaZKfm3, https://arquivos.receitafederal.gov.br/index.php/s/ZenXi32pbxCGnyw, https://spedy.com.br/blog/manual-do-split-payment |

Não encontrei repositórios oficiais da RFB no GitHub sobre NF-e/DF-e (autorizadores), SPED ou split payment. O usuário `github.com/serpro` é uma pessoa física, não o órgão (fonte: `gh api users/serpro`).

**Ecossistema comunitário existente (concorrência e prior art):**
- **MCP servers** sobre a calculadora: https://github.com/Izaiaspertrelly/mcp-calculadora-rtc e https://github.com/bispado/mcp-calculadora-rtc.
- **Wrapper Delphi:** https://github.com/andre-djsystem/CalculadoraRTC.
- **Exemplo de determinação de cClassTrib:** https://github.com/andre-djsystem/ModelagemRTC.
- **API "Tributon":** https://github.com/juliopessan/Tributon.
- **Copiloto para PMEs:** https://github.com/Wesley-SdS/tributo-claro.
- **Mirrors do pacote offline:** https://github.com/nfe/rtc-calculadora-offline.
- **[inferência]** Já existem wrappers simples. A diferenciação tem de vir de UX, multi-CNPJ, auditoria em lote e atualização rápida das tabelas.

---

## 4. Candidatos naturais a funcionalidade de SaaS **[inferência]**

| # | Funcionalidade | Base oficial | Esforço | Observação |
|---|---|---|---|---|
| 1 | Consulta de tabelas (cClassTrib, CST, NCM, NBS, alíquotas, fundamentação), com histórico por vigência | Flyway do regime-regular e `dados-abertos` públicos | Baixo | Sem risco de cálculo. Serve de porta de entrada e SEO. |
| 2 | Calculadora CBS/IBS/IS manual, com memória de cálculo e fundamentação legal | Motor do regime-regular | Médio (JAR em container) ou alto (port para TS) | É o núcleo. Exige testes de equivalência e versão do motor visível. |
| 3 | Auditoria de XML (NF-e/NFC-e/NFS-e): validar XSD, recalcular e apontar divergências | `/xml/validate`, `/observabilidade/regime-geral` (erros por item) | Médio | É o "FiscalCheck" da conversa. A observabilidade por item já entrega a classificação dos erros. |
| 4 | Geração de grupos XML IBS/CBS para ERPs e emissores | `/xml/generate` | Baixo-médio | Público: software houses, via API. |
| 5 | DANFSe em PDF a partir do XML | gerador-danfse (Go ou WASM) | Baixo | Commodity, mas pronto e stateless. |
| 6 | Calculadora do Simples Nacional | simples-nacional | Baixo-médio | Incompleta até a alíquota efetiva (Release 16, Receita Integra autenticado). |
| 7 | Monitor de atualizações normativas e de tabelas (novas versões V00xx, cClassTrib) | `dados-abertos/versao`, releases do GitHub | Baixo | O GitHub está atrás da produção (V0059 contra V0073), então é preciso acompanhar a fonte online. |
| 8 | Simulação para PSPs ou financeiro baseada no split payment | Manual e Swagger RFB/CGIBS e o "split payment simplificado" do motor | Alto | Nicho regulado. Melhor deixar para depois. |

**Decisões que estes fatos impõem:**
1. **Rodar o JAR oficial em container ou portar para TS.** O código pode ser usado e derivado livremente pela MIT, mas o port carrega o custo de acompanhar cada release, e o GitHub já está defasado em relação à produção.
2. **Fonte da verdade das tabelas.** As opções são o Flyway do GitHub (defasado), os `dados-abertos` online (públicos) ou o Conformidade Fácil (exige certificado ICP-Brasil).
3. **Responsabilidade.** A RFB não garante suporte nem correção (art. 6º da Portaria Cotec 342), então o SaaS precisa de termos de uso e versionamento explícito do motor e da base.
