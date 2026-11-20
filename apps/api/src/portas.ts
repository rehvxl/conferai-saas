// Portas para serviços externos (IA, Stripe, fonte de CNPJ, Receita, e-mail).
// Cada ticket acrescenta a sua aqui; em produção entra a implementação real, nos testes um fake.
export type Portas = Record<never, never>;
