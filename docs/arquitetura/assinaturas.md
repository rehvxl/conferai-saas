# Módulo `assinaturas`

Assinatura do Pro no Stripe: Checkout, portal do assinante e webhooks. Código em `apps/api/src/assinaturas/`.

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

**Assinaturas.** O módulo `assinaturas` é o único que fala do Stripe, pela porta `PortaStripe` (Checkout e portal do assinante; adaptador HTTP sem SDK, fake nos testes). O estado da Assinatura vem **só de webhooks** (`POST /webhooks/stripe`): a assinatura `Stripe-Signature` é verificada (HMAC-SHA256 sobre o corpo bruto, tolerância de 5 minutos) antes de qualquer leitura; `customer.subscription.created`, `.updated` e `.deleted` gravam o espelho em `assinaturas.assinatura` (uma linha por Conta, ligada pelo metadado `contaId` posto no Checkout), e o id de cada evento em `assinaturas.evento_stripe` na mesma transação, o que torna a reentrega inofensiva; evento mais antigo que o último aplicado é ignorado. O `planos` pergunta `situacaoDe(contaId)` e deriva o Pro: `active`/`trialing` vale; cancelamento agendado vale até o fim do período; `past_due`/`unpaid` vale pelo Prazo de tolerância (7 dias a partir da primeira falha, com e-mail ao contador) e depois a Conta volta ao Gratuito, sem apagar nada (só a criação é bloqueada pelos limites). Sem `STRIPE_*` a Assinatura fica indisponível (`503 assinatura_indisponivel`, botão desabilitado na C2).
