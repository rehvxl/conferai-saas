// Porta do Stripe (só o que o Conferai pede a ele). O estado da Assinatura não passa por aqui: vem por webhook.
export type PortaStripe = {
  criarSessaoDeCheckout(pedido: {
    contaId: string;
    email: string;
    // Cliente do Stripe já criado numa Assinatura anterior da Conta: reaproveita cartão e faturas.
    clienteId?: string;
    precoId: string;
    urlSucesso: string;
    urlCancelamento: string;
  }): Promise<{ url: string }>;
  criarSessaoDoPortal(pedido: { clienteId: string; urlRetorno: string }): Promise<{ url: string }>;
  // Encerra a cobrança imediatamente (exclusão LGPD da Conta; issue #38).
  cancelarAssinatura(assinaturaStripeId: string): Promise<void>;
};
