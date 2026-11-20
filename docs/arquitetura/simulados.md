# Módulo `simulados`

Google e Stripe simulados para uso local. Código em `apps/api/src/simulados/` (rotas), `contas/google-simulado.ts` e `assinaturas/simulado.ts`.

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

**Provedores simulados.** Com `PROVEDORES_SIMULADOS=true` (padrão em desenvolvimento sem credenciais; a configuração recusa o valor com `NODE_ENV=production`) a API usa um Google e um Stripe locais no lugar dos reais, pelas mesmas portas e pelo mesmo caminho: o Google simulado intercepta só a troca de código do Better Auth e a URL do Google vira a tela de consentimento da web (`/simulado/google`); o Stripe simulado implementa `PortaStripe` com páginas locais (`/simulado/stripe/<sessão>`) e, ao agir, monta o evento `customer.subscription.*` assinado com o segredo do webhook e o entrega a `processarWebhook`, de modo que o estado da Assinatura continua vindo só de evento verificado. As rotas `/simulado/*` só existem com o modo ligado e os simuladores são os mesmos dos testes da API.
