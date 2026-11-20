import type { PortaStripe } from "./assinaturas/porta-stripe.ts";
import type { PortaCnpj } from "./empresas-atendidas/index.ts";
import type { PortaReceita } from "./tabelas/porta-receita.ts";

export type MensagemDeEmail = { para: string; assunto: string; texto: string };

// Portas para serviços externos (IA, Stripe, fonte de CNPJ, Receita, e-mail).
// Cada ticket acrescenta a sua aqui; em produção entra a implementação real, nos testes um fake.
export type Portas = {
  email: { enviar(mensagem: MensagemDeEmail): Promise<void> };
  cnpj?: PortaCnpj;
  receita?: PortaReceita;
  stripe?: PortaStripe;
};
