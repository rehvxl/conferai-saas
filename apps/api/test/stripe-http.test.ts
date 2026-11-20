import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarStripeHttp } from "../src/assinaturas/index.ts";

// Servidor local no lugar do Stripe: confere o que o adaptador manda pela rede sem falar com o Stripe de verdade.
type Chamada = { caminho: string; autorizacao?: string; campos: URLSearchParams };
const chamadas: Chamada[] = [];
let resposta: { status: number; corpo: unknown } = { status: 200, corpo: {} };
let servidor: Server;
let urlBase: string;

const lerCorpo = async (req: IncomingMessage) => {
  const partes: Buffer[] = [];
  for await (const p of req) partes.push(p as Buffer);
  return Buffer.concat(partes).toString();
};

beforeAll(async () => {
  servidor = createServer(async (req, res) => {
    chamadas.push({
      caminho: req.url ?? "",
      autorizacao: req.headers.authorization,
      campos: new URLSearchParams(await lerCorpo(req)),
    });
    res.writeHead(resposta.status, { "content-type": "application/json" });
    res.end(JSON.stringify(resposta.corpo));
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  urlBase = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((ok) => servidor.close(ok)));

describe("adaptador HTTP do Stripe", () => {
  it("pede o checkout de Assinatura com o preço, a Conta e o metadado que liga os eventos", async () => {
    resposta = { status: 200, corpo: { url: "https://checkout.stripe.com/c/pay/cs_test_1" } };
    const stripe = criarStripeHttp("sk_test_chave", urlBase);

    const sessao = await stripe.criarSessaoDeCheckout({
      contaId: "conta-1",
      email: "ana@exemplo.teste",
      precoId: "price_1",
      urlSucesso: "http://web/ok",
      urlCancelamento: "http://web/cancelou",
    });

    expect(sessao).toEqual({ url: "https://checkout.stripe.com/c/pay/cs_test_1" });
    const chamada = chamadas.at(-1);
    expect(chamada?.caminho).toBe("/v1/checkout/sessions");
    expect(chamada?.autorizacao).toBe("Bearer sk_test_chave");
    expect(Object.fromEntries(chamada?.campos ?? [])).toEqual({
      mode: "subscription",
      "line_items[0][price]": "price_1",
      "line_items[0][quantity]": "1",
      client_reference_id: "conta-1",
      "subscription_data[metadata][contaId]": "conta-1",
      customer_email: "ana@exemplo.teste",
      success_url: "http://web/ok",
      cancel_url: "http://web/cancelou",
    });
  });

  it("reaproveita o cliente em vez do e-mail quando a Conta já tem um", async () => {
    resposta = { status: 200, corpo: { url: "https://checkout.stripe.com/c/pay/cs_test_2" } };

    await criarStripeHttp("sk_test_chave", urlBase).criarSessaoDeCheckout({
      contaId: "conta-1",
      email: "ana@exemplo.teste",
      clienteId: "cus_9",
      precoId: "price_1",
      urlSucesso: "http://web/ok",
      urlCancelamento: "http://web/cancelou",
    });

    const campos = Object.fromEntries(chamadas.at(-1)?.campos ?? []);
    expect(campos.customer).toBe("cus_9");
    expect(campos.customer_email).toBeUndefined();
  });

  it("abre o portal do assinante para o cliente", async () => {
    resposta = { status: 200, corpo: { url: "https://billing.stripe.com/p/session/x" } };

    const sessao = await criarStripeHttp("sk_test_chave", urlBase).criarSessaoDoPortal({
      clienteId: "cus_9",
      urlRetorno: "http://web/conta/plano",
    });

    expect(sessao.url).toBe("https://billing.stripe.com/p/session/x");
    expect(chamadas.at(-1)?.caminho).toBe("/v1/billing_portal/sessions");
    expect(Object.fromEntries(chamadas.at(-1)?.campos ?? [])).toEqual({
      customer: "cus_9",
      return_url: "http://web/conta/plano",
    });
  });

  it("falha, sem repetir o texto do Stripe, quando ele recusa", async () => {
    resposta = {
      status: 400,
      corpo: {
        error: {
          type: "invalid_request_error",
          code: "resource_missing",
          message: "ana@exemplo.teste",
        },
      },
    };

    const erro = await criarStripeHttp("sk_test_chave", urlBase)
      .criarSessaoDoPortal({ clienteId: "cus_x", urlRetorno: "http://web" })
      .catch((e: Error) => e);

    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).message).toBe(
      "Stripe respondeu 400 (invalid_request_error/resource_missing)",
    );
  });
});
