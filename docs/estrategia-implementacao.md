# Estratégia de implementação

**Local primeiro, infraestrutura depois.** Todas as ondas (1 a 4) são construídas e validadas na máquina local. Só depois da validação local completa começam domínio, VPS, Coolify e as configurações de produção. O CI no GitHub Actions faz parte da construção, não da infraestrutura, e existe desde o primeiro PR.

## Ambiente local

Um `docker compose` sobe o que é serviço; as aplicações rodam em modo de desenvolvimento.

| Dependência | Localmente |
|---|---|
| Postgres | Container no compose |
| Fila de jobs | O mesmo Postgres, com o worker rodando local (ADR 0003) |
| E-mail | Mailpit no compose (captura todos os e-mails) |
| GlitchTip | Opcional no compose; erros também vão para o console |
| Stripe | Modo de testes, com Stripe CLI repassando webhooks para a API local |
| Login Google | Cliente OAuth de desenvolvimento com redirect para `localhost` |
| Login Apple (onda 4) | Exige Apple Developer Program; testado no app nativo, que não depende de domínio |
| Anthropic | Chave real de desenvolvimento com limite de gasto baixo; testes usam fake |
| Fonte de CNPJ | API pública real em desenvolvimento; testes usam fake |
| Receita Federal | Endpoints públicos reais e scripts do GitHub; testes usam fake e fixtures |
| JAR oficial (oráculo) | Java 21 local ou container, só para os testes diferenciais do motor |
| App (onda 4) | Expo com simulador iOS e emulador Android |

Testes automatizados nunca chamam serviço externo real: usam os fakes definidos em `CODING_STANDARDS.md`.

## Ordem

1. **Fundação**: esqueleto do monorepo, Biome, Vitest, Testcontainers, compose, CI, pacote `contratos`, tratamento de erros RFC 9457, harness de teste da API com o teste de isolamento entre Contas.
2. **Motor**: port do cálculo com o oráculo do JAR rodando no CI desde o primeiro caso.
3. **Onda 1**: Contas, Planos e Assinatura (Stripe em teste), Empresas atendidas, catálogo, Versões das tabelas e sincronização, Classificação, Simulação.
4. **Onda 2**: Simulador da Reforma.
5. **Onda 3**: Auditoria e DANFSe.
6. **Onda 4**: API pública e sandbox, lote, Simples Nacional, login Apple, app.
7. **Validação local completa** (critério abaixo).
8. **Infraestrutura**: domínio, VPS, Coolify, GlitchTip, backups externos, DNS, credenciais de produção (Stripe, Google, Apple, Anthropic), roteiros em `docs/operacao/`.

Cada onda é fatiada em tickets verticais (da API à tela) que terminam testáveis localmente.

## Critério de "tudo ok" antes da infraestrutura

- CI verde na `main`: tipos, Biome, testes da API, testes diferenciais do motor, ponta a ponta do web e do app.
- Todas as histórias da spec (issue #1) demonstráveis localmente.
- Avaliação da Classificação com o gabarito das tabelas e com ~200 Itens reais de um contador.
- Fluxo completo de Assinatura em modo de testes do Stripe: assinar, falhar pagamento, cancelar, voltar ao Gratuito.
- O mesmo `docker compose` de imagens de produção (web, api, worker, Postgres, GlitchTip) sobe local e passa o ponta a ponta, provando que o que vai para o Coolify funciona.
- Termos de uso e política de privacidade redigidos.

## Riscos de deixar a infraestrutura para o fim

- Nenhum contador real usa o produto antes de todas as ondas ficarem prontas; o feedback chega tarde. Se isso pesar, a infraestrutura pode ser antecipada para logo depois da onda 1 sem mudar o resto da ordem.
- Registrar o domínio `claratributo.com.br` não depende da infraestrutura e deve ser feito logo, para não perdê-lo.
