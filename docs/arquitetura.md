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
| `planos` | Plano, Conta de teste, limites e consumo | 1 |
| `assinaturas` | Assinatura do Pro no Stripe: Checkout, portal do assinante e webhooks | 1 |
| `empresasAtendidas` | Cadastro por CNPJ com dados públicos | 1 |
| `catalogo` | Itens por Empresa atendida, importação de planilha | 1 |
| `tabelas` | Versões das tabelas (retrato imutável), carga inicial do oráculo 1.7.2, consulta web (NCM, NBS, CST, cClassTrib) por Versão ou por data, sincronização, diferenças entre Versões e histórico de um código | 1 |
| `classificacao` | Regra → Haiku → validação; sugerida e confirmada; histórico | 1 |
| `simulacao` | Simulação com memória de cálculo; Simulador da Reforma | 1–2 |
| `auditoria` | Auditoria de NF-e/NFS-e, DANFSe (gerador oficial em WASM) | 3 |
| `apiPublica` | Chaves de API, rate limit, sandbox, grupos XML | 4 |

Um módulo só fala com outro pela interface pública dele. Serviços externos (como o e-mail, com SMTP/Mailpit em desenvolvimento) ficam atrás de portas próprias, trocadas por fakes nos testes. O `contas` expõe `exigirConta`, que entrega o `contaId` da sessão aos demais módulos, e `exigirAdministrador` (404 para quem não é o dono do produto, ver `ADMIN_EMAILS`); `exigirConta` também recusa com 403 a Conta que ainda não aceitou os termos (a do Google, antes da tela A2).

**Planos e limites.** O Plano é derivado, não guardado: sem Assinatura vigente nem concessão ativa a Conta é Gratuita (Assinatura vigente vence a concessão: origem `assinatura`). O `planos` guarda só as concessões da Conta de teste (histórico só de acréscimo: concedida e revogada, com motivo, data de fim opcional e quem agiu) e o consumo mensal (`planos.consumo`: Conta, mês de Brasília e recurso). Limites: Gratuito 1 Empresa atendida (arquivadas contam, Q12), 20 Classificações e 20 Simulações por mês; Pro Empresas atendidas e Simulações ilimitadas e 1.000 Classificações por mês. Os módulos de Empresas atendidas, Classificação e Simulação chamam `exigirVagaParaEmpresa`, `verificar` e `registrarConsumo` no ponto de uso; o registro confere e soma numa instrução só (`insert ... on conflict do update ... where usadas + n <= limite`), então requisições simultâneas nunca passam do limite. Passar do limite lança `LimiteDoPlanoAtingido` (RFC 9457, `402`, com `recurso`, `plano`, `limite` e `usadas`). O aviso de proximidade (`proximo`) começa em 80% do limite (suposição 5 de `docs/design/arquitetura-informacao.md`). Ler, editar e exportar o que já existe nunca passa por essas funções (história 18). Empresas atendidas não vive no `planos`: a contagem entra por `contarEmpresas` em `criarApp`, para o módulo dono da tabela fornecer.

**Assinaturas.** O módulo `assinaturas` é o único que fala do Stripe, pela porta `PortaStripe` (Checkout e portal do assinante; adaptador HTTP sem SDK, fake nos testes). O estado da Assinatura vem **só de webhooks** (`POST /webhooks/stripe`): a assinatura `Stripe-Signature` é verificada (HMAC-SHA256 sobre o corpo bruto, tolerância de 5 minutos) antes de qualquer leitura; `customer.subscription.created`, `.updated` e `.deleted` gravam o espelho em `assinaturas.assinatura` (uma linha por Conta, ligada pelo metadado `contaId` posto no Checkout), e o id de cada evento em `assinaturas.evento_stripe` na mesma transação, o que torna a reentrega inofensiva; evento mais antigo que o último aplicado é ignorado. O `planos` pergunta `situacaoDe(contaId)` e deriva o Pro: `active`/`trialing` vale; cancelamento agendado vale até o fim do período; `past_due`/`unpaid` vale pelo Prazo de tolerância (7 dias a partir da primeira falha, com e-mail ao contador) e depois a Conta volta ao Gratuito, sem apagar nada (só a criação é bloqueada pelos limites). Sem `STRIPE_*` a Assinatura fica indisponível (`503 assinatura_indisponivel`, botão desabilitado na C2).

**Empresas atendidas.** O módulo `empresasAtendidas` (schema Postgres `empresas_atendidas`) cadastra pelo CNPJ, numérico ou alfanumérico, validado pelos dígitos verificadores em `@conferai/contratos/cnpj` (a mesma regra na API e na web). Os dados públicos (razão social, nome fantasia, CNAE, município, UF, situação cadastral e, se optante, o Simples Nacional) vêm da **fonte de CNPJ**, uma porta própria (`PortaCnpj`) cuja implementação real consulta a BrasilAPI (gratuita, sem chave, com limite de tempo); indisponibilidade vira `503` (`fonte_de_cnpj_indisponivel`) e CNPJ desconhecido, `404`. O regime tributário não vem da fonte fora do Simples: o contador o escolhe. CNPJ baixado não é cadastrado (`422`, a situação é a da fonte no momento do cadastro, não a do corpo); inapto e suspenso entram com aviso. O CNPJ é único por Conta (arquivadas inclusive) e viaja só no corpo das requisições e na coluna do banco: as rotas usam o id opaco (`/empresas-atendidas/{id}`), e o CNPJ nunca entra em URL nem em log. Na busca de E1, o termo com cara de CNPJ (8+ caracteres de CNPJ e ao menos 4 dígitos) não é gravado na URL da página: a tela o envia numa ação do servidor (corpo de POST) e mantém o resultado no estado; só termos de razão social e nome fantasia ficam em `?q=`. Cadastrar chama `exigirVagaParaEmpresa` do `planos` dentro de uma transação com trava por Conta (dois cadastros ao mesmo tempo não passam do limite), e `contarEmpresas` em `criarApp` é a contagem real, arquivadas inclusive (Q12). Arquivar e desarquivar (`PATCH` com `arquivada`) não passam pelo limite: a empresa já conta; empresa arquivada é só leitura até desarquivar. Itens e pendências por Empresa entram com o módulo `catalogo`: até lá a web mostra zero.

**Provedores simulados.** Com `PROVEDORES_SIMULADOS=true` (padrão em desenvolvimento sem credenciais; a configuração recusa o valor com `NODE_ENV=production`) a API usa um Google e um Stripe locais no lugar dos reais, pelas mesmas portas e pelo mesmo caminho: o Google simulado intercepta só a troca de código do Better Auth e a URL do Google vira a tela de consentimento da web (`/simulado/google`); o Stripe simulado implementa `PortaStripe` com páginas locais (`/simulado/stripe/<sessão>`) e, ao agir, monta o evento `customer.subscription.*` assinado com o segredo do webhook e o entrega a `processarWebhook`, de modo que o estado da Assinatura continua vindo só de evento verificado. As rotas `/simulado/*` só existem com o modo ligado e os simuladores são os mesmos dos testes da API.

O navegador só fala com a origem da web: o `proxy.ts` do Next encaminha `/contas/*` à API e protege as rotas do painel. O cookie de sessão fica na origem da web, e o servidor do Next o usa para perguntar à API quem é a Conta (guarda do painel em `dominio/sessao.ts`).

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

**Consulta por data, diferenças e histórico** (módulo `tabelas`, leitura pública por ora)

- **Por data:** `em=AAAA-MM-DD` nas consultas resolve a Versão vigente na data (a de `data_publicacao` mais recente até ela; antes da primeira, `404 versao_tabelas_inexistente_para_data`). No detalhe de um código, `em` também escolhe a linha de vigência que cobre a data; sem linha que cubra, vale a mais recente.
- **Diferenças:** `GET /tabelas/diferencas?de=&para=` lista, por tabela (NCM, NBS, CST, cClassTrib), os códigos acrescentados, removidos e alterados entre duas Versões quaisquer, com o antes e o depois de cada campo alterado (descrição, vigência, fundamentação legal, CST, tipo de alíquota, alíquotas, cClassTrib vinculados). Cada tabela lista no máximo 500 mudanças (`truncado`); os totais são completos. O par que a sincronização acabou de calcular (a anterior e a nova) vem de `tabelas.diff_versao`, onde o resumo completo é gravado; qualquer outro par, ou linha em formato antigo, é calculado na hora (as Versões são imutáveis, então o resultado não muda).
- **Histórico:** `GET /tabelas/{ncm|nbs|c-class-trib}/{codigo}/historico` devolve as Versões em que o código muda em relação à Versão guardada logo antes dela, da mais nova para a mais antiga; a primeira Versão guardada é só ponto de partida.
- **Estado da sincronização:** `GET /tabelas/sincronizacao` devolve a última sincronização bem-sucedida (sem nenhuma, a carga da Versão mais recente), a falha mais recente ainda sem sucesso depois dela (só o instante, nunca a mensagem) e `desatualizada`: mais de 48 horas sem sucesso (padrão 7.7 da arquitetura de informação). É o que a web usa para a faixa "as tabelas podem estar desatualizadas".

## Infraestrutura

Um VPS (ADR 0005) com Coolify publicando `web`, `api`, `worker`, Postgres e GlitchTip a cada merge na `main`. Backups do Postgres copiados para fora do VPS. Roteiros de operação em `docs/operacao/`.
