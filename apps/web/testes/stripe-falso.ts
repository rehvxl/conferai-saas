import { createServer, type Server } from "node:http";
import { PORTA_DO_STRIPE } from "./e2e-portas";

export const URL_DO_STRIPE = `http://localhost:${PORTA_DO_STRIPE}`;
// Configuração de teste da API (as três variáveis do Stripe) e o segredo com que o e2e assina os webhooks.
export const CHAVE_DO_STRIPE = "sk_test_e2e";
export const SEGREDO_DO_WEBHOOK = "whsec_e2e_segredo_de_teste";
export const PRECO_PRO = "price_e2e_pro";

// Stripe de mentira, só para o e2e: a API real fala com ele pelo adaptador HTTP de verdade (`STRIPE_API_URL`).
// Devolve páginas simples no lugar do checkout e do portal e guarda os pedidos recebidos em `/registro`.
export const iniciarStripeFalso = async (): Promise<Server> => {
  const pedidos: { caminho: string; campos: Record<string, string> }[] = [];
  const servidor = createServer(async (req, res) => {
    const caminho = req.url ?? "";
    if (req.method === "GET" && caminho === "/registro") {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(pedidos));
      return;
    }
    if (req.method === "GET" && caminho.startsWith("/pagina/")) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(
        `<!doctype html><html lang="pt-BR"><title>Stripe de mentira</title><h1>Stripe de mentira</h1>`,
      );
      return;
    }
    if (req.method === "POST") {
      const partes: Buffer[] = [];
      for await (const p of req) partes.push(p as Buffer);
      const campos = Object.fromEntries(new URLSearchParams(Buffer.concat(partes).toString()));
      pedidos.push({ caminho, campos });
      const checkout = caminho === "/v1/checkout/sessions";
      const alvo = checkout ? campos.client_reference_id : campos.customer;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          url: `${URL_DO_STRIPE}/pagina/${checkout ? "checkout" : "portal"}/${alvo}`,
        }),
      );
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((ok) => servidor.listen(PORTA_DO_STRIPE, ok));
  return servidor;
};
