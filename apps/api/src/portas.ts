export type MensagemDeEmail = { para: string; assunto: string; texto: string };

// Portas para serviços externos (IA, Stripe, fonte de CNPJ, Receita, e-mail).
// Cada módulo acrescenta a sua no próprio `modulo.ts` (declaration merging); em produção entra a
// implementação real, nos testes um fake.
export interface Portas {
  email: { enviar(mensagem: MensagemDeEmail): Promise<void> };
}
